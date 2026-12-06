
<!DOCTYPE html>
<html lang="ru">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">

    <title>Stickman — Skeleton Demo</title>

    <link rel="stylesheet" href="css/style.css">

    <script src="https://cdnjs.cloudflare.com/ajax/libs/p5.js/1.11.10/p5.min.js"></script>
</head>
<body>

    <div class="toolbar">
        <strong>Stickman</strong>
        <span>Skeleton / Inverse Kinematics</span>
        <span class="hint">Перетаскиваем pelvis мышкой</span>
        
        <div style="position:absolute; z-index:1000;"> 
<button onclick="animation.addKeyframe(0)">
    Keyframe 0
</button>

<button onclick="animation.addKeyframe(30)">
    Keyframe 30
</button>

<button onclick="animation.play()">
    Play
</button>

<button onclick="animation.pause()">
    Pause
</button>

<button onclick="animation.saveToServer()">
    Save JSON
</button>

</div>
        
    </div>

    <main id="canvas-container"></main>


<?php

require_once __DIR__ . '/config.php';

$skeletonConfig = loadSkeletonConfig();

?>

<script>
    window.SKELETON_CONFIG = <?= json_encode(
        $skeletonConfig,
        JSON_UNESCAPED_UNICODE |
        JSON_HEX_TAG |
        JSON_HEX_AMP |
        JSON_HEX_APOS |
        JSON_HEX_QUOT
    ) ?>;
</script>
<script src="js/clc.js?v=7"></script>
<script src="js/sketch.js?v=7"></script>
<script src="js/animation.js?r=7"></script>



</body>
</html>
