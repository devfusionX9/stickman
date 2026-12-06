class Animation {
    constructor(stickman, options = {}) {
        this.stickman = stickman;

        this.fps = options.fps || 30;
        this.loop = options.loop !== undefined ? options.loop : true;

        this.keyframes = [];
        this.currentFrame = 0;
        this.duration = 0;

        this.isPlaying = false;
        this.startTime = 0;
        this.startFrame = 0;
    }

    // Получение координат объекта
    getPoint(object) {
        if (!object) return null;

        return {
            x: object.x,
            y: object.y
        };
    }

    // Установка координат
    setPoint(object, point) {
        if (!object || !point) return;

        object.x = point.x;
        object.y = point.y;
    }

    // Записываем текущую позу
    capturePose() {
        const s = this.stickman;

        return {
            pelvis: this.getPoint(s.pelvis),

            torsoAngle: s.torsoAngle,
            neckAngle: s.neckAngle,

            handL: this.getPoint(s.handL),
            handR: this.getPoint(s.handR),

            footL: {
                ankle: this.getPoint(s.footL.ankle),
                angle: s.footL.angle
            },

            footR: {
                ankle: this.getPoint(s.footR.ankle),
                angle: s.footR.angle
            }
        };
    }

    // Добавляем ключевой кадр
    addKeyframe(frame) {
        const pose = this.capturePose();

        const existing = this.keyframes.findIndex(
            key => key.frame === frame
        );

        const keyframe = {
            frame: frame,
            pose: pose
        };

        if (existing >= 0) {
            this.keyframes[existing] = keyframe;
        } else {
            this.keyframes.push(keyframe);
        }

        this.keyframes.sort((a, b) => a.frame - b.frame);

        this.duration = Math.max(this.duration, frame);

        console.log('Keyframe added:', frame, pose);
    }

    // Применяем сохранённую позу
    applyPose(pose) {
        if (!pose) return;

        const s = this.stickman;

        // Сначала перемещаем таз и устанавливаем углы
        this.setPoint(s.pelvis, pose.pelvis);

        s.torsoAngle = pose.torsoAngle;
        s.neckAngle = pose.neckAngle;

        // Обновляем скелет после перемещения таза
        s.update();

        // Затем устанавливаем управляющие точки конечностей
        this.setPoint(s.handL, pose.handL);
        this.setPoint(s.handR, pose.handR);

        this.setPoint(s.footL.ankle, pose.footL.ankle);
        this.setPoint(s.footR.ankle, pose.footR.ankle);

        s.footL.angle = pose.footL.angle;
        s.footR.angle = pose.footR.angle;

        s.update();
    }

    // Линейная интерполяция
    lerp(a, b, t) {
        return a + (b - a) * t;
    }

    interpolatePose(a, b, t) {
        return {
            pelvis: {
                x: this.lerp(a.pelvis.x, b.pelvis.x, t),
                y: this.lerp(a.pelvis.y, b.pelvis.y, t)
            },

            torsoAngle: this.lerp(a.torsoAngle, b.torsoAngle, t),
            neckAngle: this.lerp(a.neckAngle, b.neckAngle, t),

            handL: {
                x: this.lerp(a.handL.x, b.handL.x, t),
                y: this.lerp(a.handL.y, b.handL.y, t)
            },

            handR: {
                x: this.lerp(a.handR.x, b.handR.x, t),
                y: this.lerp(a.handR.y, b.handR.y, t)
            },

            footL: {
                ankle: {
                    x: this.lerp(a.footL.ankle.x, b.footL.ankle.x, t),
                    y: this.lerp(a.footL.ankle.y, b.footL.ankle.y, t)
                },
                angle: this.lerp(a.footL.angle, b.footL.angle, t)
            },

            footR: {
                ankle: {
                    x: this.lerp(a.footR.ankle.x, b.footR.ankle.x, t),
                    y: this.lerp(a.footR.ankle.y, b.footR.ankle.y, t)
                },
                angle: this.lerp(a.footR.angle, b.footR.angle, t)
            }
        };
    }

    // Получаем позу для указанного кадра
    getPoseAt(frame) {
        if (this.keyframes.length === 0) return null;

        if (frame <= this.keyframes[0].frame) {
            return this.keyframes[0].pose;
        }

        const last = this.keyframes[this.keyframes.length - 1];

        if (frame >= last.frame) {
            return last.pose;
        }

        for (let i = 0; i < this.keyframes.length - 1; i++) {
            const a = this.keyframes[i];
            const b = this.keyframes[i + 1];

            if (frame >= a.frame && frame <= b.frame) {
                const t = (frame - a.frame) / (b.frame - a.frame);

                return this.interpolatePose(a.pose, b.pose, t);
            }
        }

        return null;
    }

    // Устанавливаем позу на конкретном кадре
    goToFrame(frame) {
        this.currentFrame = frame;

        const pose = this.getPoseAt(frame);

        if (pose) {
            this.applyPose(pose);
        }
    }
    
    
    //////////////////////////////////////////////////////////

// Создание короткой анимации
createShortAnimation(interval = 10) {
    this.pause();

    this.initialPose = this.capturePose();

    this.keyframes = [];

    for (let i = 0; i < 6; i++) {
        this.keyframes.push({
            frame: i * interval,
            pose: null,
            editable: true
        });
    }

    // Седьмой кадр — автоматический возврат
    this.keyframes.push({
        frame: 6 * interval,
        pose: JSON.parse(JSON.stringify(this.initialPose)),
        editable: false
    });

    this.duration = 6 * interval;
    this.currentFrame = 0;

    console.log('Short animation created');
}


	// Запись пользовательской позы
	setShortKeyframe(index) {
		if (index < 0 || index > 5) {
			console.warn('Invalid keyframe index');
			return;
		}

		const keyframe = this.keyframes[index];

		if (!keyframe || !keyframe.editable) return;

		keyframe.pose = this.capturePose();

		console.log('Pose saved:', index + 1);
	}


	// Проверка готовности анимации
	isShortAnimationReady() {
		return this.keyframes.length === 7 &&
			this.keyframes.slice(0, 6).every(k => k.pose !== null);
	}



   ///////////////////////////////////////////////////////////
    // Запуск
    play() {
        if (this.keyframes.length < 2) {
            console.warn('Need at least two keyframes');
            return;
        }

        this.isPlaying = true;
        this.startTime = millis();
        this.startFrame = this.currentFrame;
    }

    // Пауза
    pause() {
        this.isPlaying = false;
    }

    // Остановка и возврат в начало
    stop() {
        this.isPlaying = false;
        this.goToFrame(0);
    }

    // Вызывается постоянно из draw()
    update() {
        if (!this.isPlaying) return;

        const elapsed = millis() - this.startTime;

        let frame = this.startFrame +
            elapsed * this.fps / 1000;

        const firstFrame = this.keyframes[0].frame;
        const lastFrame = this.keyframes[this.keyframes.length - 1].frame;

        if (frame > lastFrame) {
            if (this.loop) {
                const length = lastFrame - firstFrame;

                frame = firstFrame +
                    ((frame - firstFrame) % length);
            } else {
                frame = lastFrame;
                this.isPlaying = false;
            }
        }

        this.goToFrame(frame);
    }

    // JSON
    toJSON() {
        return {
            version: 1,
            name: 'anim1',
            fps: this.fps,
            loop: this.loop,
            duration: this.duration,
            keyframes: this.keyframes
        };
    }

    load(data) {
        this.fps = data.fps || 30;
        this.loop = data.loop !== undefined ? data.loop : true;
        this.duration = data.duration || 0;

        this.keyframes = data.keyframes || [];

        this.keyframes.sort((a, b) => a.frame - b.frame);

        this.currentFrame = 0;
    }

    // Сохранение на сервере
    async saveToServer(url = 'save-animation.php') {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(this.toJSON())
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.error || 'Save failed');
        }

        return result;
    }
    
    
    
    
}
