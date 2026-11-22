const ru = {
  translation: {
    nav: {
      games: 'Игры',
      about: 'О проекте',
      switchToEnglish: 'Переключить язык на английский',
      switchToRussian: 'Переключить язык на русский',
    },
    theme: {
      switchToLight: 'Включить светлую тему',
      switchToDark: 'Включить тёмную тему',
    },
    notFound: {
      eyebrow: 'СТРАНИЦА НЕ НАЙДЕНА',
      title: 'Кажется, вы забрели не туда',
      description: 'Страница, которую вы ищете, не существует или была перемещена.',
      backToCatalog: 'Вернуться в каталог',
    },
    aboutPage: {
      eyebrow: 'О ПРОЕКТЕ',
      title: 'Коллекция демо-игр',
      description:
        'Lucky Games объединяет демонстрационные игры с разными игровыми механиками и визуальными стилями.',
      details: 'В каталоге представлены Claw Machine и Crowns of Kemet.',
      backToGames: 'Вернуться к играм',
    },
    hero: {
      collection: 'КОЛЛЕКЦИЯ ИГР',
      headlineFirst: 'Найди игру',
      headlineSecond: 'под своё настроение.',
      description: 'Две истории, два мира и один выбор — с чего начнётся твоё приключение?',
      browseGames: 'Смотреть игры',
    },
    catalog: {
      title: 'Каталог игр',
      selectHint: 'Выбери карточку, чтобы отметить игру',
      selected: 'Выбрана игра «{{title}}»',
      gameNumber: 'ИГРА {{number}}',
      selectedBadge: 'ВЫБРАНА',
    },
    games: {
      clawMachine: {
        artwork: 'CLAW MACHINE',
        title: 'Claw Machine',
        description: 'Лови игрушки клешнёй и проверь свою ловкость.',
        category: 'Аркада · Призы',
      },
      goldenTemple: {
        artwork: 'CROWNS OF KEMET',
        title: 'Crowns of Kemet',
        description: 'Путешествие по древним залам в поисках артефактов.',
        category: 'Приключение · Классика',
      },
    },
    game: {
      canvasLabel: 'Игровое поле Crowns of Kemet',
      loading: 'Загрузка игры…',
      loadError: 'Не удалось загрузить игру. Повторите попытку.',
      recoveringRound: 'Восстанавливаем предыдущий раунд…',
      recoverRoundError:
        'Не удалось восстановить раунд. Повторите попытку после подключения к серверу.',
      incompatibleServer: 'Сервер игры использует устаревшую версию API. Перезапустите сервер.',
      retry: 'Повторить',
      insufficientBalance: 'Недостаточно монет для MAX BET.',
    },
    footer: { tagline: 'Играй в своём ритме' },
  },
} as const;

export default ru;
