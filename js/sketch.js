

// ======================================
// STICKMAN
// ======================================



// ======================================
// SCENE
// ======================================

let stickman;

let animation;



let platform;

let canvasWidth = 960;
let canvasHeight = 640;

let draggingFoot = null;
let draggingFootRotation = null;

let draggingHand = null;

let draggingPelvis = false;
let draggingTorso = false;
let draggingNeck = false;

let dragOffsetX = 0;
let dragOffsetY = 0;

let rotationStartPointer = 0;
let rotationStartAngle = 0;


// ======================================
// SETUP
// ======================================

function setup() {

    let canvas = createCanvas(
        canvasWidth,
        canvasHeight
    );

    canvas.parent('canvas-container');

    let P = CONFIG.platform;

    platform = {
        x: P.x,
        y: P.y,
        w: P.width,
        h: P.height
    };

    stickman = new Stickman(
        canvasWidth / 2,
        platform.y,
        platform
    );
    
    animation = new Animation(stickman);
}


// ======================================
// DRAW
// ======================================

function draw() {

    background('#ffffff');

    // Платформа

    noStroke();
    fill('#adb5bd');

    rect(
        platform.x,
        platform.y,
        platform.w,
        platform.h,
        4
    );

    stroke('#868e96');
    strokeWeight(1);

    line(
        platform.x,
        platform.y,
        platform.x + platform.w,
        platform.y
    );

    // Персонаж

    stickman.draw();

    // Подсказка

    noStroke();
    fill('#868e96');

    textSize(12);
    textAlign(LEFT);

    text(
        'Drag: pelvis, hands, feet, torso, neck and foot controls',
        20,
        25
    );
    
    
    if (animation) {
    animation.update();
	}
    
}


// ======================================
// MOUSE PRESSED
// ======================================

function mousePressed() {

    let s = stickman;

    // 1. Управляющие шарики поворота ступней

    let controlL = s.footL.getControlPosition(
        s.footControlDistance
    );

    let controlR = s.footR.getControlPosition(
        s.footControlDistance
    );

    if (dist(mouseX, mouseY, controlL.x, controlL.y) <
        s.footControlRadius + 8) {

        draggingFootRotation = s.footL;

    } else if (
        dist(mouseX, mouseY, controlR.x, controlR.y) <
        s.footControlRadius + 8
    ) {

        draggingFootRotation = s.footR;
    }

    if (draggingFootRotation) {

        draggingFootRotation.active = true;

        rotationStartPointer = Math.atan2(
            mouseY - draggingFootRotation.ankle.y,
            mouseX - draggingFootRotation.ankle.x
        );

        rotationStartAngle = draggingFootRotation.angle;

        return false;
    }


    // 2. Кисти

    if (s.handL.contains(mouseX, mouseY)) {

        draggingHand = s.handL;

    } else if (s.handR.contains(mouseX, mouseY)) {

        draggingHand = s.handR;
    }

    if (draggingHand) {

        draggingHand.active = true;

        dragOffsetX = mouseX - draggingHand.x;
        dragOffsetY = mouseY - draggingHand.y;

        return false;
    }


    // 3. Ступни

    if (s.footL.contains(mouseX, mouseY)) {

        draggingFoot = s.footL;

    } else if (s.footR.contains(mouseX, mouseY)) {

        draggingFoot = s.footR;
    }

    if (draggingFoot) {

        draggingFoot.active = true;

        dragOffsetX = mouseX - draggingFoot.ankle.x;
        dragOffsetY = mouseY - draggingFoot.ankle.y;

        return false;
    }


    // 4. Наклон туловища — шарик chest

    if (s.chest.contains(mouseX, mouseY)) {

        draggingTorso = true;

        s.chest.active = true;

        rotationStartPointer = Math.atan2(
            mouseY - s.pelvis.y,
            mouseX - s.pelvis.x
        );

        rotationStartAngle = s.torsoAngle;

        return false;
    }


    // 5. Поворот шеи

    if (s.neck.contains(mouseX, mouseY)) {

        draggingNeck = true;

        s.neck.active = true;

        rotationStartPointer = Math.atan2(
            mouseY - s.chest.y,
            mouseX - s.chest.x
        );

        rotationStartAngle = s.neckAngle;

        return false;
    }


    // 6. Pelvis

    if (s.pelvis.contains(mouseX, mouseY)) {

        draggingPelvis = true;

        s.pelvis.active = true;

        return false;
    }
}


// ======================================
// MOUSE DRAGGED
// ======================================

function mouseDragged() {

    let s = stickman;


    // 1. Поворот ступни

    if (draggingFootRotation) {

        let foot = draggingFootRotation;

        let currentPointer = Math.atan2(
            mouseY - foot.ankle.y,
            mouseX - foot.ankle.x
        );

        let delta = angleDifference(
            currentPointer,
            rotationStartPointer
        );

        foot.angle = constrain(
            rotationStartAngle + delta,
            -s.footAngleLimit,
            s.footAngleLimit
        );

        foot.applyPlatformCollision(platform);

        s.update();

        return false;
    }


    // 2. Перемещение кистей

    if (draggingHand) {

        let shoulder = draggingHand === s.handL
            ? s.shoulderL
            : s.shoulderR;

        let x = mouseX - dragOffsetX;
        let y = mouseY - dragOffsetY;

        let dx = x - shoulder.x;
        let dy = y - shoulder.y;

        let d = Math.sqrt(dx * dx + dy * dy);

        let maxReach = s.armLength1 + s.armLength2 - 1;
        let minReach = Math.abs(
            s.armLength1 - s.armLength2
        ) + 1;

        if (d > maxReach) {

            let scale = maxReach / d;

            x = shoulder.x + dx * scale;
            y = shoulder.y + dy * scale;

        } else if (d < minReach) {

            let scale = minReach / Math.max(d, 0.001);

            x = shoulder.x + dx * scale;
            y = shoulder.y + dy * scale;
        }

        draggingHand.setPosition(x, y);

        s.update();

        return false;
    }


    // 3. Перемещение ступней

    if (draggingFoot) {

        let hip = draggingFoot === s.footL
            ? s.hipL
            : s.hipR;

        draggingFoot.moveTo(
            mouseX - dragOffsetX,
            mouseY - dragOffsetY,
            platform,
            hip,
            s.legLength1 + s.legLength2 - 1
        );

        s.update();

        return false;
    }


    // 4. Наклон туловища

    if (draggingTorso) {

        let currentPointer = Math.atan2(
            mouseY - s.pelvis.y,
            mouseX - s.pelvis.x
        );

        let delta = angleDifference(
            currentPointer,
            rotationStartPointer
        );

        s.torsoAngle = constrain(
            rotationStartAngle + delta,
            -s.torsoAngleLimit,
            s.torsoAngleLimit
        );

        s.update();

        return false;
    }


    // 5. Поворот шеи

    if (draggingNeck) {

        let currentPointer = Math.atan2(
            mouseY - s.chest.y,
            mouseX - s.chest.x
        );

        let delta = angleDifference(
            currentPointer,
            rotationStartPointer
        );

        s.neckAngle = constrain(
            rotationStartAngle + delta,
            -s.neckAngleLimit,
            s.neckAngleLimit
        );

        s.update();

        return false;
    }


    // 6. Перемещение таза

    if (draggingPelvis) {

        let pelvis_V_constrait_UP =
            CONFIG.pose.pelvis_V_constrait_UP;

        let pelvis_V_constrait_DOWN =
            CONFIG.pose.pelvis_V_constrait_DOWN;

        s.pelvis.x = constrain(
            mouseX,
            s.baseX - 75,
            s.baseX + 75
        );

        s.pelvis.y = constrain(
            mouseY,
            platform.y - pelvis_V_constrait_UP,
            platform.y - pelvis_V_constrait_DOWN
        );

        s.update();

        return false;
    }
}


// ======================================
// MOUSE RELEASED
// ======================================

function mouseReleased() {

    if (draggingHand) {
        draggingHand.active = false;
        draggingHand = null;
    }

    if (draggingFoot) {
        draggingFoot.active = false;
        draggingFoot = null;
    }

    if (draggingFootRotation) {
        draggingFootRotation.active = false;
        draggingFootRotation = null;
    }

    if (draggingPelvis) {
        stickman.pelvis.active = false;
        draggingPelvis = false;
    }

    if (draggingTorso) {
        stickman.chest.active = false;
        draggingTorso = false;
    }

    if (draggingNeck) {
        stickman.neck.active = false;
        draggingNeck = false;
    }
}
