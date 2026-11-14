# Ресурсы claw-machine

Изображения лежат в `public/claw-assets`. `ClawImageAssets.ts` содержит пути к файлам, а `ClawAssetKey.ts` — стабильные ключи для обращения к ним. Опечатки в исходных именах `hlaw_hub.png` и `frize_chute.png` сохранены в путях; ключи названы `hub` и `prizeChute`.

`registerClawAssets.ts` регистрирует изображения в одном PixiJS bundle. `ClawAssetLoader.ts` загружает его перед созданием сцены и освобождает после выхода из последнего экземпляра игры. В коде игры используйте `AssetsController.loadAll()` и `AssetsController.getTexture(key)`.

Сейчас сцена использует `background.png`, `claw_machine.png` и `glass_chamber.png`. Остальные изображения загружаются для следующих этапов оформления игры.
