# Ресурсы claw-machine

Изображения лежат в `public/claw-assets`. `ClawImageAssets.ts` содержит пути к файлам, а `ClawAssetKey.ts` — стабильные ключи для обращения к ним. Опечатки в исходных именах `hlaw_hub.png` и `frize_chute.png` сохранены в путях; ключи названы `hub` и `prizeChute`.

`registerClawAssets.ts` регистрирует изображения в одном PixiJS bundle. `ClawAssetLoader.ts` загружает его перед созданием сцены и освобождает после выхода из последнего экземпляра игры. В коде игры используйте `AssetsController.loadAll()` и `AssetsController.getTexture(key)`.

Сейчас сцена использует `background.png`, части корпуса из `machine`, детали хваталки из `claw`, `ghost.png` из `toys` и стекло из `glass_front_separate.png` и `glass_right_separate.png`. Остальные изображения, включая новые стеклянные панели, загружаются для следующих этапов оформления игры.
