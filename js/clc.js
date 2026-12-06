
const CONFIG = window.SKELETON_CONFIG;

// ======================================
// HELPERS
// ======================================

function rotatePoint(x, y, angle) {
    let c = Math.cos(angle);
    let s = Math.sin(angle);

    return {
        x: x * c - y * s,
        y: x * s + y * c
    };
}

function angleDifference(a, b) {
    return Math.atan2(
        Math.sin(a - b),
        Math.cos(a - b)
    );
}

function drawSegment(a, b, weight = 4) {
    stroke('#252a30');
    strokeWeight(weight);
    line(a.x, a.y, b.x, b.y);
}


// ======================================
// JOINT
// ======================================

class Joint {

    constructor(name, x, y, radius = 6) {
        this.name = name;
        this.x = x;
        this.y = y;
        this.radius = radius;
        this.color = '#222';
        this.active = false;
    }

    setPosition(x, y) {
        this.x = x;
        this.y = y;
    }

    draw() {
        noStroke();
        fill(this.active ? '#ff9800' : this.color);
        circle(this.x, this.y, this.radius * 2);
    }

    contains(x, y) {
        return dist(this.x, this.y, x, y) < this.radius + 8;
    }
}


// ======================================
// FOOT
// ======================================

class Foot {

    constructor(name, x, floorY, direction, config, jointRadius) {

        this.name = name;
        this.direction = direction;

        this.length = config.length;
        this.height = config.height;

        this.angle = 0;

        this.floorY = floorY;
        this.active = false;

        this.ankle = new Joint(
            name + '_ankle',
            x,
            floorY - this.height,
            jointRadius
        );
    }


    // Координаты углов ступни

    getCorners() {

        let local = [
            { x: 0, y: 0 },
            { x: this.direction * this.length, y: 0 },
            { x: this.direction * this.length, y: this.height },
            { x: 0, y: this.height }
        ];

        return local.map(point => {

            let p = rotatePoint(
                point.x,
                point.y,
                this.angle
            );

            return {
                x: this.ankle.x + p.x,
                y: this.ankle.y + p.y
            };
        });
    }


    // Проверка попадания мыши в ступню

    contains(x, y) {

        let dx = x - this.ankle.x;
        let dy = y - this.ankle.y;

        let p = rotatePoint(dx, dy, -this.angle);

        let minX = this.direction === -1
            ? -this.length
            : 0;

        let maxX = this.direction === -1
            ? 0
            : this.length;

        return (
            p.x >= minX - 5 &&
            p.x <= maxX + 5 &&
            p.y >= -5 &&
            p.y <= this.height + 5
        );
    }


    // Положение управляющего шарика

    getControlPosition(distance) {

        let angle = -Math.PI / 2 + this.angle;

        return {
            x: this.ankle.x + Math.cos(angle) * distance,
            y: this.ankle.y + Math.sin(angle) * distance
        };
    }


    // Не даём ступне проваливаться сквозь платформу

    applyPlatformCollision(platform) {

        let corners = this.getCorners();

        let minX = Math.min(...corners.map(p => p.x));
        let maxX = Math.max(...corners.map(p => p.x));
        let maxY = Math.max(...corners.map(p => p.y));

        let overlapsPlatform = (
            maxX > platform.x &&
            minX < platform.x + platform.w
        );

        if (overlapsPlatform && maxY > platform.y) {

            this.ankle.y -= maxY - platform.y;
        }
    }


    // Перемещение ступни

    moveTo(x, y, platform, hip, maxReach) {

        let dx = x - hip.x;
        let dy = y - hip.y;

        let distance = Math.sqrt(dx * dx + dy * dy);

        if (distance > maxReach) {

            let scale = maxReach / distance;

            x = hip.x + dx * scale;
            y = hip.y + dy * scale;
        }

        this.ankle.setPosition(x, y);

        this.applyPlatformCollision(platform);
    }


    // Рисование

    draw() {

        push();

        translate(this.ankle.x, this.ankle.y);
        rotate(this.angle);

        stroke('#252a30');
        strokeWeight(2);

        fill(this.active ? '#ffcc80' : '#495057');

        let x = this.direction === -1
            ? -this.length
            : 0;

        rect(
            x,
            0,
            this.length,
            this.height,
            3
        );

        pop();

        this.ankle.draw();
    }
}


// ======================================
// INVERSE KINEMATICS
// ======================================

function solveIK(start, end, length1, length2, side) {

    let dx = end.x - start.x;
    let dy = end.y - start.y;

    let d = Math.sqrt(dx * dx + dy * dy);

    if (d < 0.001) d = 0.001;

    let maxReach = length1 + length2 - 0.001;
    let minReach = Math.abs(length1 - length2) + 0.001;

    let actualDistance = constrain(d, minReach, maxReach);

    let ux = dx / d;
    let uy = dy / d;

    let a = (
        length1 * length1 -
        length2 * length2 +
        actualDistance * actualDistance
    ) / (2 * actualDistance);

    let h = Math.sqrt(
        Math.max(0, length1 * length1 - a * a)
    );

    let px = -uy;
    let py = ux;

    return {
        x: start.x + ux * a + px * h * side,
        y: start.y + uy * a + py * h * side
    };
}

class Stickman {

    constructor(x, floorY, platform) {

        this.platform = platform;
        this.baseX = x;

        let B = CONFIG.body;
        let A = CONFIG.arms;
        let L = CONFIG.legs;
        let F = CONFIG.feet;
        let J = CONFIG.joints;

        let C = CONFIG.controls || {};
        let POSE = CONFIG.pose;

        this.bodyConfig = B;

        this.legLength1 = L.upperLength;
        this.legLength2 = L.lowerLength;

        this.armLength1 = A.upperLength;
        this.armLength2 = A.lowerLength;

        // Управляющие параметры

        this.torsoAngle = 0;
        this.neckAngle = 0;

        this.footAngleLimit =
            (C.footAngleLimit || 110) * Math.PI / 180;

        this.torsoAngleLimit =
            (C.torsoAngleLimit || 55) * Math.PI / 180;

        this.neckAngleLimit =
            (C.neckAngleLimit || 75) * Math.PI / 180;

        this.footControlDistance =
            C.footControlDistance || 24;

        this.footControlRadius =
            C.footControlRadius || 5;

        // Начальное положение таза

        let pelvisY = floorY - POSE.pelvisHeight;

        // Основные суставы

        this.pelvis = new Joint(
            'pelvis',
            x,
            pelvisY,
            J.pelvis
        );

        this.chest = new Joint(
            'chest',
            x,
            pelvisY - B.torsoLength,
            J.chest
        );

        this.neck = new Joint(
            'neck',
            x,
            pelvisY - B.torsoLength - B.neckLength,
            J.neck
        );

        this.head = new Joint(
            'head',
            x,
            pelvisY - B.torsoLength - B.neckLength - B.headOffset,
            B.headRadius
        );

        // Плечи

        this.shoulderL = new Joint(
            'shoulderL',
            x - B.shoulderWidth / 2,
            pelvisY - B.torsoLength + 5,
            J.shoulder
        );

        this.shoulderR = new Joint(
            'shoulderR',
            x + B.shoulderWidth / 2,
            pelvisY - B.torsoLength + 5,
            J.shoulder
        );

        // Кисти

        let leftHand = A.initialHandOffset.left;
        let rightHand = A.initialHandOffset.right;

        this.handL = new Joint(
            'handL',
            x + leftHand[0],
            pelvisY + leftHand[1],
            J.hand
        );

        this.handR = new Joint(
            'handR',
            x + rightHand[0],
            pelvisY + rightHand[1],
            J.hand
        );

        // Локти

        this.elbowL = new Joint(
            'elbowL',
            x - 60,
            pelvisY - 65,
            J.elbow
        );

        this.elbowR = new Joint(
            'elbowR',
            x + 60,
            pelvisY - 65,
            J.elbow
        );

        // Тазобедренные суставы

        this.hipL = new Joint(
            'hipL',
            x - B.hipWidth / 2,
            pelvisY + 5,
            J.hip
        );

        this.hipR = new Joint(
            'hipR',
            x + B.hipWidth / 2,
            pelvisY + 5,
            J.hip
        );

        // Ступни

        this.footL = new Foot(
            'left',
            x - F.ankleOffset,
            floorY,
            -1,
            F,
            J.ankle
        );

        this.footR = new Foot(
            'right',
            x + F.ankleOffset,
            floorY,
            1,
            F,
            J.ankle
        );

        // Колени

        this.kneeL = new Joint(
            'kneeL',
            x - 35,
            floorY - 105,
            J.knee
        );

        this.kneeR = new Joint(
            'kneeR',
            x + 35,
            floorY - 105,
            J.knee
        );

        // Отслеживание перемещения таза

        this.lastPelvisX = x;
        this.lastPelvisY = pelvisY;

        this.update();
    }


    // ==================================
    // UPDATE
    // ==================================

    update() {

        let x = this.pelvis.x;
        let y = this.pelvis.y;

        let B = this.bodyConfig;

        // Смещение тела

        let dx = x - this.lastPelvisX;
        let dy = y - this.lastPelvisY;

        // Кисти следуют за перемещением таза

        this.handL.x += dx;
        this.handL.y += dy;

        this.handR.x += dx;
        this.handR.y += dy;

        this.lastPelvisX = x;
        this.lastPelvisY = y;

        // Направление туловища

        let torsoVector = rotatePoint(
            0,
            -B.torsoLength,
            this.torsoAngle
        );

        this.chest.setPosition(
            x + torsoVector.x,
            y + torsoVector.y
        );

        // Плечи вращаются вместе с туловищем

        let shoulderL = rotatePoint(
            -B.shoulderWidth / 2,
            5,
            this.torsoAngle
        );

        let shoulderR = rotatePoint(
            B.shoulderWidth / 2,
            5,
            this.torsoAngle
        );

        this.shoulderL.setPosition(
            this.chest.x + shoulderL.x,
            this.chest.y + shoulderL.y
        );

        this.shoulderR.setPosition(
            this.chest.x + shoulderR.x,
            this.chest.y + shoulderR.y
        );

        // Шея вращается относительно туловища

        let totalNeckAngle =
            this.torsoAngle + this.neckAngle;

        let neckVector = rotatePoint(
            0,
            -B.neckLength,
            totalNeckAngle
        );

        this.neck.setPosition(
            this.chest.x + neckVector.x,
            this.chest.y + neckVector.y
        );

        // Голова следует за шеей

        let headVector = rotatePoint(
            0,
            -B.headOffset,
            totalNeckAngle
        );

        this.head.setPosition(
            this.neck.x + headVector.x,
            this.neck.y + headVector.y
        );

        // Левая рука

        let leftElbow = solveIK(
            this.shoulderL,
            this.handL,
            this.armLength1,
            this.armLength2,
            -1
        );

        this.elbowL.setPosition(
            leftElbow.x,
            leftElbow.y
        );

        // Правая рука

        let rightElbow = solveIK(
            this.shoulderR,
            this.handR,
            this.armLength1,
            this.armLength2,
            1
        );

        this.elbowR.setPosition(
            rightElbow.x,
            rightElbow.y
        );

        // Тазобедренные суставы

        this.hipL.setPosition(
            x - B.hipWidth / 2,
            y + 5
        );

        this.hipR.setPosition(
            x + B.hipWidth / 2,
            y + 5
        );

        // Левая нога

        let leftKnee = solveIK(
            this.hipL,
            this.footL.ankle,
            this.legLength1,
            this.legLength2,
            1
        );

        this.kneeL.setPosition(
            leftKnee.x,
            leftKnee.y
        );

        // Правая нога

        let rightKnee = solveIK(
            this.hipR,
            this.footR.ankle,
            this.legLength1,
            this.legLength2,
            -1
        );

        this.kneeR.setPosition(
            rightKnee.x,
            rightKnee.y
        );
    }


    // ==================================
    // DRAW
    // ==================================

    draw() {

        this.update();

        // Ноги

        drawSegment(this.hipL, this.kneeL, 5);
        drawSegment(this.kneeL, this.footL.ankle, 5);

        drawSegment(this.hipR, this.kneeR, 5);
        drawSegment(this.kneeR, this.footR.ankle, 5);

        // Ступни

        this.footL.draw();
        this.footR.draw();

        // Туловище

        drawSegment(this.pelvis, this.chest, 7);

        // Шея

        drawSegment(this.chest, this.neck, 5);

        // Голова

        noFill();
        stroke('#252a30');
        strokeWeight(4);

        circle(
            this.head.x,
            this.head.y,
            this.bodyConfig.headRadius * 2
        );

        // Руки

        drawSegment(this.shoulderL, this.elbowL);
        drawSegment(this.elbowL, this.handL);

        drawSegment(this.shoulderR, this.elbowR);
        drawSegment(this.elbowR, this.handR);

        // Линия плеч

        drawSegment(
            this.shoulderL,
            this.shoulderR,
            5
        );

        // Суставы

        this.drawJoints();

        // Управляющие шарики ступней

        this.drawFootControls();
    }


    // ==================================
    // JOINTS
    // ==================================

    drawJoints() {

        let joints = [
            this.pelvis,
            this.chest,
            this.neck,

            this.shoulderL,
            this.shoulderR,

            this.elbowL,
            this.elbowR,

            this.handL,
            this.handR,

            this.hipL,
            this.hipR,

            this.kneeL,
            this.kneeR
        ];

        for (let joint of joints) {
            joint.draw();
        }
    }


    // ==================================
    // FOOT ROTATION CONTROLS
    // ==================================

    drawFootControls() {

        let controls = [
            this.footL,
            this.footR
        ];

        noStroke();

        for (let foot of controls) {

            let p = foot.getControlPosition(
                this.footControlDistance
            );

            fill(
                foot.active
                    ? '#ff9800'
                    : '#17a2b8'
            );

            circle(
                p.x,
                p.y,
                this.footControlRadius * 2
            );
        }
    }
}
