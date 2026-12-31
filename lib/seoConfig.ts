export type SupportedSeoLang = 'en' | 'fr' | 'es' | 'zh' | 'hi' | 'ar' | 'ja';

export type SeoViewKey =
  | 'start'
  | 'playing'
  | 'feedback'
  | 'end'
  | 'review'
  | 'family-tree'
  | 'hall-of-fame'
  | 'privacy'
  | 'terms';

export interface SeoFaqItem {
  question: string;
  answer: string;
}

export interface LanguageSeoConfig {
  code: SupportedSeoLang;
  htmlLang: string;
  hreflang: string;
  ogLocale: string;
  dir: 'ltr' | 'rtl';
  nativeLabel: string;
  siteName: string;
  alternateName: string;
  appleTitle: string;
  title: string;
  description: string;
  keywords: string;
  ogImageAlt: string;
  genre: string;
  featureList: string[];
  faqItems: SeoFaqItem[];
  viewTitles: Partial<Record<SeoViewKey, string>>;
  viewDescriptions: Partial<Record<SeoViewKey, string>>;
  noscript: {
    heading: string;
    summary: string;
    erasLabel: string;
    eras: string[];
    modesLabel: string;
    modes: string[];
    languagesLabel: string;
    note: string;
  };
}

export const SUPPORTED_SEO_LANGS: SupportedSeoLang[] = [
  'en',
  'fr',
  'es',
  'zh',
  'hi',
  'ar',
  'ja',
];

export const LANG_STORAGE_KEY = 'uk_monarchs_lang';
export const DEFAULT_CANONICAL_FALLBACK = 'https://ukmonarchstimeline.app';

export const SEO_BY_LANG: Record<SupportedSeoLang, LanguageSeoConfig> = {
  en: {
    code: 'en',
    htmlLang: 'en',
    hreflang: 'en',
    ogLocale: 'en_GB',
    dir: 'ltr',
    nativeLabel: 'English',
    siteName: 'UK Monarchs Timeline',
    alternateName: 'British Kings & Queens Timeline Quiz',
    appleTitle: 'UK Monarchs',
    title: 'UK Monarchs Timeline – Royal History Quiz & Family Tree',
    description:
      'Test your knowledge of 63 British monarchs from 802 AD to Charles III. Place kings and queens on the timeline, explore family trees, and play daily.',
    keywords:
      'UK monarchs timeline, British kings and queens quiz, English monarchs order, royal history game, royal family tree, Anglo-Saxon kings, Norman, Plantagenet, Tudor, Stuart, Hanover, Windsor, Egbert, Charles III, daily history challenge',
    ogImageAlt: 'UK Monarchs Timeline – Interactive British Royal History Game & Family Tree',
    genre: 'Educational History Trivia & Timeline Game',
    featureList: [
      '63 British and English monarchs from Egbert (802 AD) to Charles III',
      'Three quiz modes: Guess the Year, Guess the Successor, and Guess the Monarch',
      'Interactive royal family tree and dynasty lineage explorer',
      'Era filters spanning Anglo-Saxon, Norman, Plantagenet, Tudor, Stuart, Hanover, and Windsor',
      'Daily challenge, personal progress mastery tracker, and Hall of Fame leaderboard',
      'Available in 7 languages: English, French, Spanish, Chinese, Hindi, Arabic, and Japanese',
    ],
    faqItems: [
      {
        question: 'How many British and English monarchs are included in UK Monarchs Timeline?',
        answer:
          'The game covers 63 monarchs spanning more than 1,200 years of history, from King Egbert of Wessex (802 AD) through the Anglo-Saxon, Danish, Norman, Plantagenet, Tudor, Stuart, Hanover, and Windsor dynasties to King Charles III.',
      },
      {
        question: 'What game modes and study tools are available?',
        answer:
          'You can play Guess the Year, Guess the Successor, and Guess the Monarch across All Eras or individual historical periods, compete in a Daily Challenge, review every monarch chronologically, and explore an interactive Monarch Family Tree with contemporary world leaders.',
      },
      {
        question: 'Which languages does UK Monarchs Timeline support?',
        answer:
          'The entire app—including monarch biographies, quiz modes, the interactive family tree, and progress tracking—supports 7 languages: English, French, Spanish, Simplified Chinese, Hindi, Arabic (with full right-to-left layout), and Japanese.',
      },
    ],
    viewTitles: {
      review: 'All 63 UK Monarchs (802–Present) – UK Monarchs Timeline',
      'family-tree': 'Royal Family Tree & Dynasty Lineage – UK Monarchs Timeline',
      'hall-of-fame': 'Hall of Fame Leaderboard – UK Monarchs Timeline',
      privacy: 'Privacy Policy – UK Monarchs Timeline',
      terms: 'Terms of Service – UK Monarchs Timeline',
    },
    viewDescriptions: {
      review:
        'Browse all 63 English and British monarchs from Egbert (802 AD) to Charles III with reign dates, royal houses, portraits, coats of arms, and historical summaries.',
      'family-tree':
        'Explore the interactive British royal family tree with parents, spouses, children, dynasty lineage, and contemporary UK PMs, US Presidents, and French rulers.',
      'hall-of-fame':
        'See the highest-scoring royal history players on the global UK Monarchs Timeline Hall of Fame leaderboard.',
    },
    noscript: {
      heading: 'UK Monarchs Timeline – Royal History Quiz & Family Tree',
      summary:
        'Test your knowledge of 63 English and British monarchs from Egbert (802 AD) to King Charles III. Place kings and queens on the interactive timeline, guess successors, review every royal house, and explore the interactive Monarch Family Tree.',
      erasLabel: 'Historical Eras Covered',
      eras: [
        'Anglo-Saxon & Danish (802–1066)',
        'Norman & Plantagenet (1066–1485)',
        'Tudor (1485–1603)',
        'Stuart (1603–1714)',
        'Hanover & Windsor (1714–Present)',
      ],
      modesLabel: 'Game Modes & Features',
      modes: [
        'Guess the Year on an interactive timeline',
        'Guess the Successor',
        'Guess the Monarch from historical clues',
        'Daily Challenge, Progress Mastery Tracker & Hall of Fame',
        'Interactive Monarch Family Tree & Dynasty Lineage Overview',
      ],
      languagesLabel: 'Available in 7 Languages',
      note: 'Please enable JavaScript to play the interactive quiz and explore the family tree.',
    },
  },
  fr: {
    code: 'fr',
    htmlLang: 'fr',
    hreflang: 'fr',
    ogLocale: 'fr_FR',
    dir: 'ltr',
    nativeLabel: 'Français',
    siteName: 'Chronologie des Monarques Britanniques',
    alternateName: 'Quiz des Rois et Reines d’Angleterre et du Royaume-Uni',
    appleTitle: 'Monarques UK',
    title: 'Monarques Britanniques – Quiz Historique & Généalogie',
    description:
      'Testez vos connaissances sur 63 monarques britanniques de 802 à Charles III. Placez rois et reines sur la frise, explorez l’arbre royal et jouez chaque jour.',
    keywords:
      'monarques britanniques, rois et reines d’Angleterre, chronologie royale, quiz histoire britannique, arbre généalogique royal, Tudor, Plantagenêt, Stuart, Windsor, Egbert, Charles III, jeu éducatif histoire',
    ogImageAlt: 'Chronologie des Monarques Britanniques – Jeu interactif et arbre généalogique royal',
    genre: 'Jeu éducatif de quiz et chronologie historique',
    featureList: [
      '63 monarques anglais et britanniques d’Egbert (802) à Charles III',
      'Trois modes de jeu : Devinez l’année, Devinez le successeur et Devinez le monarque',
      'Arbre généalogique royal interactif et vue dynastique',
      'Filtres par époque : Anglo-Saxons, Normands, Plantagenêts, Tudor, Stuart, Hanovre et Windsor',
      'Défi quotidien, suivi de maîtrise personnel et classement mondial',
      'Disponible en 7 langues : français, anglais, espagnol, chinois, hindi, arabe et japonais',
    ],
    faqItems: [
      {
        question: 'Combien de monarques britanniques sont inclus dans le jeu ?',
        answer:
          'Le jeu couvre 63 monarques sur plus de 1 200 ans d’histoire, du roi Egbert de Wessex (802) jusqu’au roi Charles III, en passant par les dynasties anglo-saxonne, danoise, normande, Plantagenêt, Tudor, Stuart, Hanovre et Windsor.',
      },
      {
        question: 'Quels modes de jeu et outils pédagogiques sont proposés ?',
        answer:
          'Vous pouvez deviner l’année de règne, le successeur ou le monarque à partir d’indices, relever le défi quotidien, réviser la chronologie complète et explorer un arbre généalogique interactif avec les dirigeants contemporains.',
      },
      {
        question: 'Dans quelles langues l’application est-elle disponible ?',
        answer:
          'L’application est entièrement traduite en 7 langues : français, anglais, espagnol, chinois simplifié, hindi, arabe (interface de droite à gauche) et japonais.',
      },
    ],
    viewTitles: {
      review: 'Les 63 Monarques Britanniques (802–Présent) – Chronologie',
      'family-tree': 'Arbre Généalogique Royal – Monarques Britanniques',
      'hall-of-fame': 'Temple de la Renommée – Monarques Britanniques',
      privacy: 'Politique de confidentialité – Monarques Britanniques',
      terms: 'Conditions d’utilisation – Monarques Britanniques',
    },
    viewDescriptions: {
      review:
        'Parcourez les 63 monarques anglais et britanniques d’Egbert (802) à Charles III avec leurs dates de règne, dynasties, portraits et blasons.',
      'family-tree':
        'Explorez l’arbre généalogique royal britannique interactif avec parents, conjoints, enfants et dirigeants français, britanniques et américains contemporains.',
      'hall-of-fame':
        'Découvrez les meilleurs scores mondiaux du quiz Chronologie des Monarques Britanniques.',
    },
    noscript: {
      heading: 'Chronologie des Monarques Britanniques – Quiz Historique & Généalogie',
      summary:
        'Testez vos connaissances sur 63 monarques anglais et britanniques, d’Egbert (802) au roi Charles III. Placez rois et reines sur la frise chronologique, devinez les successeurs et explorez l’arbre généalogique royal interactif.',
      erasLabel: 'Époques historiques couvertes',
      eras: [
        'Anglo-Saxons et Danois (802–1066)',
        'Normands et Plantagenêts (1066–1485)',
        'Tudor (1485–1603)',
        'Stuart (1603–1714)',
        'Hanovre et Windsor (1714–Présent)',
      ],
      modesLabel: 'Modes de jeu et fonctionnalités',
      modes: [
        'Devinez l’année sur une frise interactive',
        'Devinez le successeur',
        'Devinez le monarque à partir d’indices historiques',
        'Défi quotidien, suivi de progression et Temple de la Renommée',
        'Arbre généalogique royal et aperçu des dynasties',
      ],
      languagesLabel: 'Disponible en 7 langues',
      note: 'Veuillez activer JavaScript pour jouer au quiz interactif et explorer l’arbre généalogique.',
    },
  },
  es: {
    code: 'es',
    htmlLang: 'es',
    hreflang: 'es',
    ogLocale: 'es_ES',
    dir: 'ltr',
    nativeLabel: 'Español',
    siteName: 'Cronología de Monarcas Británicos',
    alternateName: 'Quiz de Reyes y Reinas del Reino Unido e Inglaterra',
    appleTitle: 'Monarcas RU',
    title: 'Monarcas Británicos – Quiz de Historia y Árbol Real',
    description:
      'Pon a prueba tu saber sobre 63 monarcas británicos desde 802 hasta Carlos III. Ubica reyes y reinas, explora el árbol familiar y juega cada día.',
    keywords:
      'monarcas británicos, reyes y reinas de Inglaterra, cronología real, quiz historia británica, árbol genealógico real, Tudor, Plantagenet, Estuardo, Windsor, Egberto, Carlos III, juego educativo historia',
    ogImageAlt: 'Cronología de Monarcas Británicos – Juego interactivo y árbol genealógico real',
    genre: 'Juego educativo de trivia y cronología histórica',
    featureList: [
      '63 monarcas ingleses y británicos desde Egberto (802) hasta Carlos III',
      'Tres modos de juego: Adivina el año, Adivina el sucesor y Adivina el monarca',
      'Árbol genealógico real interactivo y vista dinástica',
      'Filtros por época: anglosajones, normandos, Plantagenet, Tudor, Estuardo, Hannover y Windsor',
      'Desafío diario, seguimiento de dominio personal y salón de la fama',
      'Disponible en 7 idiomas: español, inglés, francés, chino, hindi, árabe y japonés',
    ],
    faqItems: [
      {
        question: '¿Cuántos monarcas británicos incluye el juego?',
        answer:
          'El juego abarca 63 monarcas a lo largo de más de 1.200 años de historia, desde el rey Egberto de Wessex (802) hasta el rey Carlos III, pasando por las casas anglosajona, danesa, normanda, Plantagenet, Tudor, Estuardo, Hannover y Windsor.',
      },
      {
        question: '¿Qué modos de juego y herramientas de estudio ofrece?',
        answer:
          'Puedes adivinar el año de inicio de reinado, el sucesor o el monarca a partir de pistas, completar el desafío diario, repasar toda la línea temporal y explorar el árbol genealógico interactivo junto con líderes mundiales contemporáneos.',
      },
      {
        question: '¿En qué idiomas está disponible la aplicación?',
        answer:
          'Toda la aplicación está disponible en 7 idiomas: español, inglés, francés, chino simplificado, hindi, árabe (con diseño de derecha a izquierda) y japonés.',
      },
    ],
    viewTitles: {
      review: 'Los 63 Monarcas Británicos (802–Actualidad) – Cronología',
      'family-tree': 'Árbol Genealógico Real – Monarcas Británicos',
      'hall-of-fame': 'Salón de la Fama – Monarcas Británicos',
      privacy: 'Política de privacidad – Monarcas Británicos',
      terms: 'Términos de servicio – Monarcas Británicos',
    },
    viewDescriptions: {
      review:
        'Explora los 63 monarcas ingleses y británicos desde Egberto (802) hasta Carlos III con fechas de reinado, casas reales, retratos y escudos.',
      'family-tree':
        'Recorre el árbol genealógico real británico interactivo con padres, cónyuges, hijos y gobernantes contemporáneos del Reino Unido, EE. UU. y Francia.',
      'hall-of-fame':
        'Consulta las puntuaciones más altas en la clasificación global de Cronología de Monarcas Británicos.',
    },
    noscript: {
      heading: 'Cronología de Monarcas Británicos – Quiz de Historia y Árbol Real',
      summary:
        'Pon a prueba tus conocimientos sobre 63 monarcas ingleses y británicos desde Egberto (802) hasta el rey Carlos III. Ubica reyes y reinas en la línea temporal, adivina sucesores y explora el árbol genealógico real interactivo.',
      erasLabel: 'Épocas históricas incluidas',
      eras: [
        'Anglosajona y Danesa (802–1066)',
        'Normanda y Plantagenet (1066–1485)',
        'Tudor (1485–1603)',
        'Estuardo (1603–1714)',
        'Hannover y Windsor (1714–Actualidad)',
      ],
      modesLabel: 'Modos de juego y funciones',
      modes: [
        'Adivina el año en una línea temporal interactiva',
        'Adivina el sucesor',
        'Adivina el monarca a partir de pistas históricas',
        'Desafío diario, progreso personal y Salón de la Fama',
        'Árbol genealógico real y resumen dinástico',
      ],
      languagesLabel: 'Disponible en 7 idiomas',
      note: 'Activa JavaScript para jugar al quiz interactivo y explorar el árbol genealógico.',
    },
  },
  zh: {
    code: 'zh',
    htmlLang: 'zh-Hans',
    hreflang: 'zh-Hans',
    ogLocale: 'zh_CN',
    dir: 'ltr',
    nativeLabel: '中文',
    siteName: '英国君主时间线',
    alternateName: '英国历代国王与女王历史猜谜游戏',
    appleTitle: '英国君主',
    title: '英国君主时间线 – 英国王室历史问答与互动家谱',
    description:
      '测试你对公元802年埃格伯特至查尔斯三世63位英国君主的了解！在互动时间线上排列国王与女王，探索王室家谱，挑战每日关卡。',
    keywords:
      '英国君主时间线, 英国国王女王顺序, 英国王室历史问答, 王室家谱, 都铎王朝, 金雀花王朝, 斯图亚特王朝, 汉诺威王朝, 温莎王朝, 查尔斯三世, 历史益智游戏',
    ogImageAlt: '英国君主时间线 – 互动英国王室历史游戏与家谱',
    genre: '历史知识问答与时间线教育游戏',
    featureList: [
      '涵盖公元802年埃格伯特至查尔斯三世共63位英格兰与英国君主',
      '三大游戏模式：猜年份、猜继任者、猜君主',
      '互动式王室家谱与王朝世系总览',
      '按时代筛选：盎格鲁-撒克逊、诺曼、金雀花、都铎、斯图亚特、汉诺威与温莎',
      '每日挑战、个人掌握度进度追踪与全球名人堂排行榜',
      '支持7种语言：中文、英文、法文、西班牙文、印地文、阿拉伯文、日文',
    ],
    faqItems: [
      {
        question: '《英国君主时间线》共收录了多少位君主？',
        answer:
          '本应用收录了跨越1200多年历史的63位英格兰与英国君主，从公元802年的威塞克斯国王埃格伯特，历经丹麦、诺曼、金雀花、都铎、斯图亚特、汉诺威与温莎王朝，直至现任国王查尔斯三世。',
      },
      {
        question: '游戏包含哪些模式和学习功能？',
        answer:
          '玩家可体验“猜年份”、“猜继任者”和“猜君主”三种模式，支持全时代或分朝代练习、每日挑战、按时间顺序浏览全部君主，以及查看附带同期各国领导人的互动王室家谱。',
      },
      {
        question: '应用支持哪些语言？',
        answer:
          '应用完整支持7种语言：简体中文、英语、法语、西班牙语、印地语、阿拉伯语（完整从右向左排版）和日语。',
      },
    ],
    viewTitles: {
      review: '全部63位英国君主（802年至今）– 英国君主时间线',
      'family-tree': '互动英国王室家谱与王朝世系 – 英国君主时间线',
      'hall-of-fame': '全球名人堂排行榜 – 英国君主时间线',
      privacy: '隐私政策 – 英国君主时间线',
      terms: '服务条款 – 英国君主时间线',
    },
    viewDescriptions: {
      review:
        '按时间顺序浏览从埃格伯特（802年）到查尔斯三世的全部63位英国君主，了解在位年代、王朝、肖像、纹章与历史简介。',
      'family-tree':
        '探索互动式英国王室家谱，查看每位君主的父母、配偶、子女及同期英国首相、美国总统与法国统治者。',
      'hall-of-fame': '查看《英国君主时间线》全球名人堂最高分玩家榜单。',
    },
    noscript: {
      heading: '英国君主时间线 – 英国王室历史问答与互动家谱',
      summary:
        '测试你对公元802年埃格伯特至查尔斯三世63位英格兰与英国君主的了解。在互动时间线上定位君主即位年份、猜测继任者，并探索完整的英国王室互动家谱。',
      erasLabel: '涵盖历史时期',
      eras: [
        '盎格鲁-撒克逊与丹麦时期（802–1066）',
        '诺曼与金雀花王朝（1066–1485）',
        '都铎王朝（1485–1603）',
        '斯图亚特王朝（1603–1714）',
        '汉诺威与温莎王朝（1714–至今）',
      ],
      modesLabel: '游戏模式与功能',
      modes: [
        '在互动时间线上猜年份',
        '猜继任者',
        '根据历史线索猜君主',
        '每日挑战、个人掌握度追踪与名人堂',
        '互动王室家谱与王朝世系总览',
      ],
      languagesLabel: '支持7种语言',
      note: '请启用 JavaScript 以体验互动历史问答和王室家谱。',
    },
  },
  hi: {
    code: 'hi',
    htmlLang: 'hi',
    hreflang: 'hi',
    ogLocale: 'hi_IN',
    dir: 'ltr',
    nativeLabel: 'हिन्दी',
    siteName: 'यूके सम्राटों की समय-रेखा',
    alternateName: 'ब्रिटिश राजाओं और रानियों का इतिहास क्विज़',
    appleTitle: 'यूके सम्राट',
    title: 'यूके सम्राटों की समय-रेखा – शाही इतिहास क्विज़ व वंशावली',
    description:
      '802 ई. के एगबर्ट से चार्ल्स तृतीय तक 63 ब्रिटिश सम्राटों पर अपना ज्ञान परखें। समय-रेखा पर राजा-रानी सजाएँ, शाही वंशावली देखें और रोज़ खेलें।',
    keywords:
      'यूके सम्राट समय-रेखा, ब्रिटिश राजा और रानी, इंग्लैंड के सम्राट, शाही इतिहास क्विज़, शाही वंशावली, ट्यूडर, प्लांटेजेनेट, स्टुअर्ट, विंडसर, चार्ल्स तृतीय, ऐतिहासिक खेल',
    ogImageAlt: 'यूके सम्राटों की समय-रेखा – इंटरैक्टिव ब्रिटिश शाही इतिहास गेम और वंशावली',
    genre: 'शैक्षिक इतिहास ट्रिविया और समय-रेखा गेम',
    featureList: [
      'एगबर्ट (802 ई.) से चार्ल्स तृतीय तक 63 अंग्रेज़ और ब्रिटिश सम्राट',
      'तीन क्विज़ मोड: वर्ष का अनुमान, उत्तराधिकारी का अनुमान और सम्राट का अनुमान',
      'इंटरैक्टिव शाही वंशावली और राजवंश अवलोकन',
      'युग फ़िल्टर: एंग्लो-सैक्सन, नॉर्मन, प्लांटेजेनेट, ट्यूडर, स्टुअर्ट, हनोवर और विंडसर',
      'दैनिक चुनौती, व्यक्तिगत प्रगति ट्रैकर और हॉल ऑफ़ फ़ेम लीडरबोर्ड',
      '7 भाषाओं में उपलब्ध: हिन्दी, अंग्रेज़ी, फ़्रेंच, स्पेनिश, चीनी, अरबी और जापानी',
    ],
    faqItems: [
      {
        question: 'इस गेम में कितने ब्रिटिश सम्राट शामिल हैं?',
        answer:
          'इसमें वेसेक्स के राजा एगबर्ट (802 ई.) से लेकर राजा चार्ल्स तृतीय तक 1,200 वर्षों से अधिक के इतिहास को समेटने वाले 63 अंग्रेज़ और ब्रिटिश सम्राट शामिल हैं।',
      },
      {
        question: 'कौन से गेम मोड और अध्ययन उपकरण उपलब्ध हैं?',
        answer:
          'आप वर्ष, उत्तराधिकारी या सम्राट का अनुमान लगा सकते हैं, दैनिक चुनौती खेल सकते हैं, कालक्रमानुसार सभी सम्राटों की समीक्षा कर सकते हैं और समकालीन विश्व नेताओं सहित इंटरैक्टिव शाही वंशावली देख सकते हैं।',
      },
      {
        question: 'यूके सम्राटों की समय-रेखा किन भाषाओं का समर्थन करती है?',
        answer:
          'पूरा ऐप 7 भाषाओं में उपलब्ध है: हिन्दी, अंग्रेज़ी, फ़्रेंच, स्पेनिश, सरल चीनी, अरबी (दाएँ-से-बाएँ लेआउट सहित) और जापानी।',
      },
    ],
    viewTitles: {
      review: 'सभी 63 यूके सम्राट (802–वर्तमान) – समय-रेखा',
      'family-tree': 'शाही वंशावली और राजवंश – यूके सम्राटों की समय-रेखा',
      'hall-of-fame': 'हॉल ऑफ़ फ़ेम लीडरबोर्ड – यूके सम्राटों की समय-रेखा',
      privacy: 'गोपनीयता नीति – यूके सम्राटों की समय-रेखा',
      terms: 'सेवा की शर्तें – यूके सम्राटों की समय-रेखा',
    },
    viewDescriptions: {
      review:
        'एगबर्ट (802 ई.) से चार्ल्स तृतीय तक सभी 63 ब्रिटिश सम्राटों को शासनकाल तिथियों, राजवंशों, चित्रों और ऐतिहासिक विवरण के साथ देखें।',
      'family-tree':
        'माता-पिता, जीवनसाथी, संतान और समकालीन नेताओं के साथ इंटरैक्टिव ब्रिटिश शाही वंशावली देखें।',
      'hall-of-fame': 'यूके सम्राटों की समय-रेखा के वैश्विक उच्च स्कोर लीडरबोर्ड को देखें।',
    },
    noscript: {
      heading: 'यूके सम्राटों की समय-रेखा – शाही इतिहास क्विज़ व वंशावली',
      summary:
        'एगबर्ट (802 ई.) से राजा चार्ल्स तृतीय तक 63 ब्रिटिश और अंग्रेज़ सम्राटों के बारे में अपना ज्ञान परखें। समय-रेखा पर शासनकाल का वर्ष पहचानें, उत्तराधिकारी चुनें और इंटरैक्टिव शाही वंशावली देखें।',
      erasLabel: 'शामिल ऐतिहासिक युग',
      eras: [
        'एंग्लो-सैक्सन और डेनिश (802–1066)',
        'नॉर्मन और प्लांटेजेनेट (1066–1485)',
        'ट्यूडर (1485–1603)',
        'स्टुअर्ट (1603–1714)',
        'हनोवर और विंडसर (1714–वर्तमान)',
      ],
      modesLabel: 'गेम मोड और सुविधाएँ',
      modes: [
        'इंटरैक्टिव समय-रेखा पर वर्ष का अनुमान',
        'उत्तराधिकारी का अनुमान',
        'ऐतिहासिक संकेतों से सम्राट का अनुमान',
        'दैनिक चुनौती, प्रगति ट्रैकर और हॉल ऑफ़ फ़ेम',
        'इंटरैक्टिव शाही वंशावली और राजवंश अवलोकन',
      ],
      languagesLabel: '7 भाषाओं में उपलब्ध',
      note: 'इंटरैक्टिव क्विज़ खेलने और शाही वंशावली देखने के लिए कृपया JavaScript सक्षम करें।',
    },
  },
  ar: {
    code: 'ar',
    htmlLang: 'ar',
    hreflang: 'ar',
    ogLocale: 'ar_AR',
    dir: 'rtl',
    nativeLabel: 'العربية',
    siteName: 'الجدول الزمني لملوك المملكة المتحدة',
    alternateName: 'لعبة اختبار تاريخ ملوك وملكات بريطانيا',
    appleTitle: 'ملوك بريطانيا',
    title: 'ملوك المملكة المتحدة – اختبار تاريخ وشجرة العائلة الملكية',
    description:
      'اختبر معرفتك بـ 63 ملكاً وملكة من بريطانيا من عام 802 حتى تشارلز الثالث. رتّبهم على الخط الزمني، استكشف شجرة العائلة الملكية، والعب يومياً.',
    keywords:
      'ملوك بريطانيا, ملوك المملكة المتحدة, الخط الزمني لملوك إنجلترا, اختبار التاريخ الملكي, شجرة العائلة الملكية, تيودور, بلانتاجنيت, ستيوارت, وندسور, تشارلز الثالث, لعبة تاريخ تعليمية',
    ogImageAlt: 'الجدول الزمني لملوك المملكة المتحدة – لعبة تاريخ ملكي تفاعلية وشجرة العائلة',
    genre: 'لعبة تعليمية لاختبار التاريخ والخط الزمني',
    featureList: [
      '63 ملكاً وملكة من إنجلترا وبريطانيا من إيغبرت (802 م) إلى تشارلز الثالث',
      'ثلاثة أوضاع لعب: خمّن السنة، وخمّن الخليفة، وخمّن الملك',
      'شجرة عائلة ملكية تفاعلية ونظرة عامة على السلالات',
      'تصفية حسب الحقبة: الأنجلوسكسونية، النورمان، بلانتاجنيت، تيودور، ستيوارت، هانوفر ووندسور',
      'تحدي يومي، متتبع إتقان شخصي ولوحة شرف عالمية',
      'متوفر بـ 7 لغات: العربية، الإنجليزية، الفرنسية، الإسبانية، الصينية، الهندية واليابانية',
    ],
    faqItems: [
      {
        question: 'كم عدد ملوك بريطانيا المشمولين في اللعبة؟',
        answer:
          'تغطي اللعبة 63 ملكاً وملكة على مدار أكثر من 1,200 عام من التاريخ، بدءاً من الملك إيغبرت ملك ويسيكس (802 م) وحتى الملك تشارلز الثالث.',
      },
      {
        question: 'ما أوضاع اللعب وأدوات التعلم المتاحة؟',
        answer:
          'يمكنك تخمين سنة الحكم أو الخليفة أو الملك من الأدلة التاريخية، وخوض التحدي اليومي، ومراجعة جميع الملوك زمنياً، واستكشاف شجرة العائلة الملكية التفاعلية مع القادة المعاصرين.',
      },
      {
        question: 'ما اللغات التي يدعمها التطبيق؟',
        answer:
          'يدعم التطبيق بالكامل 7 لغات: العربية (بتنسيق كامل من اليمين إلى اليسار)، الإنجليزية، الفرنسية، الإسبانية، الصينية المبسطة، الهندية واليابانية.',
      },
    ],
    viewTitles: {
      review: 'جميع ملوك بريطانيا الـ 63 (802–الحاضر) – الجدول الزمني',
      'family-tree': 'شجرة العائلة الملكية والسلالات – ملوك المملكة المتحدة',
      'hall-of-fame': 'قاعة المشاهير – الجدول الزمني لملوك المملكة المتحدة',
      privacy: 'سياسة الخصوصية – ملوك المملكة المتحدة',
      terms: 'شروط الخدمة – ملوك المملكة المتحدة',
    },
    viewDescriptions: {
      review:
        'تصفح جميع ملوك إنجلترا وبريطانيا الـ 63 من إيغبرت (802 م) إلى تشارلز الثالث مع سنوات الحكم والسلالات والصور والملخصات التاريخية.',
      'family-tree':
        'استكشف شجرة العائلة الملكية البريطانية التفاعلية مع الوالدين والأزواج والأبناء والقادة المعاصرين.',
      'hall-of-fame': 'اطلع على أعلى النتائج العالمية في لوحة قاعة المشاهير لملوك المملكة المتحدة.',
    },
    noscript: {
      heading: 'الجدول الزمني لملوك المملكة المتحدة – اختبار تاريخ وشجرة العائلة الملكية',
      summary:
        'اختبر معرفتك بـ 63 ملكاً وملكة من إنجلترا وبريطانيا من إيغبرت (802 م) إلى الملك تشارلز الثالث. ضع الملوك على الخط الزمني التفاعلي وخمّن الخلفاء واستكشف شجرة العائلة الملكية.',
      erasLabel: 'الحقب التاريخية المشمولة',
      eras: [
        'الأنجلوسكسونية والدنماركية (802–1066)',
        'النورمان وبلانتاجنيت (1066–1485)',
        'تيودور (1485–1603)',
        'ستيوارت (1603–1714)',
        'هانوفر ووندسور (1714–الحاضر)',
      ],
      modesLabel: 'أوضاع اللعب والمزايا',
      modes: [
        'خمّن السنة على الخط الزمني التفاعلي',
        'خمّن الخليفة',
        'خمّن الملك من الأدلة التاريخية',
        'التحدي اليومي، متتبع الإتقان وقاعة المشاهير',
        'شجرة العائلة الملكية التفاعلية ونظرة عامة على السلالات',
      ],
      languagesLabel: 'متوفر بـ 7 لغات',
      note: 'يرجى تفعيل JavaScript للعب الاختبار التفاعلي واستكشاف شجرة العائلة الملكية.',
    },
  },
  ja: {
    code: 'ja',
    htmlLang: 'ja',
    hreflang: 'ja',
    ogLocale: 'ja_JP',
    dir: 'ltr',
    nativeLabel: '日本語',
    siteName: '英国君主年表',
    alternateName: '英国歴代国王・女王の歴史クイズゲーム',
    appleTitle: '英国君主',
    title: '英国君主年表 – 英国王室歴史クイズ＆家系図ゲーム',
    description:
      '802年のエグバートからチャールズ3世まで63人の英国君主で知識を試そう。年表クイズ、王室家系図、デイリーチャレンジを毎日楽しめます。',
    keywords:
      '英国君主年表, イギリス歴代国王, 英国王室歴史クイズ, イギリス王室家系図, テューダー朝, プランタジネット朝, スチュアート朝, ハノーヴァー朝, ウィンザー朝, チャールズ3世, 歴史学習ゲーム',
    ogImageAlt: '英国君主年表 – インタラクティブな英国王室歴史クイズ＆家系図',
    genre: '歴史トリビア・年表教育ゲーム',
    featureList: [
      'エグバート（802年）からチャールズ3世まで63人のイングランド・英国君主を収録',
      '3つのクイズモード：即位年当て、後継者当て、君主当て',
      'インタラクティブな王室家系図と王朝系譜ビュー',
      '時代別フィルター：アングロサクソン、ノルマン、プランタジネット、テューダー、スチュアート、ハノーヴァー、ウィンザー',
      'デイリーチャレンジ、時代別習熟度トラッカー、殿堂入りランキング',
      '7言語対応：日本語・英語・フランス語・スペイン語・中国語・ヒンディー語・アラビア語',
    ],
    faqItems: [
      {
        question: '英国君主年表には何人の君主が収録されていますか？',
        answer:
          '802年のウェセックス王エグバートから現在のチャールズ3世まで、1,200年以上にわたる63人のイングランド・英国君主を収録しています。',
      },
      {
        question: 'どのようなゲームモードや学習機能がありますか？',
        answer:
          '即位年当て・後継者当て・君主当ての3モードに加え、デイリーチャレンジ、全君主の年表レビュー、同時代の英国首相・米国大統領・フランス統治者も見られる王室家系図を備えています。',
      },
      {
        question: '対応している言語を教えてください。',
        answer:
          '日本語、英語、フランス語、スペイン語、簡体字中国語、ヒンディー語、アラビア語（右から左へのレイアウト対応）の7言語に完全対応しています。',
      },
    ],
    viewTitles: {
      review: '英国君主全63人（802年〜現在）– 英国君主年表',
      'family-tree': '英国王室家系図＆王朝系譜 – 英国君主年表',
      'hall-of-fame': '殿堂入りランキング – 英国君主年表',
      privacy: 'プライバシーポリシー – 英国君主年表',
      terms: '利用規約 – 英国君主年表',
    },
    viewDescriptions: {
      review:
        'エグバート（802年）からチャールズ3世まで全63人の英国君主を在位年、王朝、肖像画、紋章、解説付きで一覧できます。',
      'family-tree':
        '両親・配偶者・子ども・王朝系譜と同時代の指導者をたどれるインタラクティブな英国王室家系図。',
      'hall-of-fame': '英国君主年表のグローバル高スコア殿堂入りランキングをチェック。',
    },
    noscript: {
      heading: '英国君主年表 – 英国王室歴史クイズ＆家系図ゲーム',
      summary:
        '802年のエグバートからチャールズ3世まで、63人のイングランド・英国君主で知識を試しましょう。インタラクティブ年表での即位年当て、後継者当て、王室家系図探索が楽しめます。',
      erasLabel: '収録されている時代',
      eras: [
        'アングロサクソン＆デンマーク朝（802–1066）',
        'ノルマン＆プランタジネット朝（1066–1485）',
        'テューダー朝（1485–1603）',
        'スチュアート朝（1603–1714）',
        'ハノーヴァー＆ウィンザー朝（1714–現在）',
      ],
      modesLabel: 'ゲームモード・機能',
      modes: [
        'インタラクティブ年表で即位年を当てる',
        '次の後継者を当てる',
        '歴史的ヒントから君主を当てる',
        'デイリーチャレンジ・進捗トラッカー・殿堂入りランキング',
        'インタラクティブ王室家系図と王朝系譜ビュー',
      ],
      languagesLabel: '7言語対応',
      note: 'インタラクティブクイズと王室家系図を利用するにはJavaScriptを有効にしてください。',
    },
  },
};

export function normalizeSeoLang(raw?: string | null): SupportedSeoLang {
  if (!raw) return 'en';
  const lower = raw.trim().toLowerCase();
  if (lower.startsWith('fr')) return 'fr';
  if (lower.startsWith('es')) return 'es';
  if (lower.startsWith('zh')) return 'zh';
  if (lower.startsWith('hi')) return 'hi';
  if (lower.startsWith('ar')) return 'ar';
  if (lower.startsWith('ja')) return 'ja';
  return 'en';
}

export function extractLangFromPath(pathname: string): SupportedSeoLang | null {
  const match = pathname.match(/^\/(en|fr|es|zh|hi|ar|ja)(?:\/|$)/i);
  return match ? normalizeSeoLang(match[1]) : null;
}

export function getSeoPathForLang(lang: SupportedSeoLang): string {
  return lang === 'en' ? '/' : `/${lang}/`;
}

export function getSeoForLanguage(raw?: string | null): LanguageSeoConfig {
  return SEO_BY_LANG[normalizeSeoLang(raw)];
}

export function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function safeJsonLdStringify(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

export function buildStructuredData(lang: SupportedSeoLang, baseUrl: string) {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const seo = SEO_BY_LANG[lang];
  const canonicalUrl = `${cleanBase}${getSeoPathForLang(lang)}`;
  const ogImageUrl = `${cleanBase}/og-image.png`;

  const breadcrumbItems = [
    {
      '@type': 'ListItem',
      position: 1,
      name: SEO_BY_LANG.en.siteName,
      item: `${cleanBase}/`,
    },
  ];
  if (lang !== 'en') {
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: 2,
      name: seo.siteName,
      item: canonicalUrl,
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${cleanBase}/#website`,
        url: canonicalUrl,
        name: seo.siteName,
        alternateName: seo.alternateName,
        inLanguage: seo.htmlLang,
        description: seo.description,
      },
      {
        '@type': 'WebApplication',
        '@id': `${cleanBase}/#app-${lang}`,
        name: seo.siteName,
        alternateName: seo.alternateName,
        url: canonicalUrl,
        applicationCategory: 'EducationalApplication',
        genre: seo.genre,
        operatingSystem: 'All',
        browserRequirements: 'Requires JavaScript',
        inLanguage: SUPPORTED_SEO_LANGS.map((code) => SEO_BY_LANG[code].hreflang),
        description: seo.description,
        image: ogImageUrl,
        screenshot: ogImageUrl,
        featureList: seo.featureList,
        educationalUse: ['Self-assessment', 'Quiz', 'History study'],
        audience: {
          '@type': 'EducationalAudience',
          educationalRole: 'student',
        },
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
      },
      {
        '@type': 'FAQPage',
        '@id': `${canonicalUrl}#faq`,
        inLanguage: seo.htmlLang,
        mainEntity: seo.faqItems.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${canonicalUrl}#breadcrumb`,
        itemListElement: breadcrumbItems,
      },
    ],
  };
}

export function buildSeoHeadHtml(lang: SupportedSeoLang, baseUrl: string): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const seo = SEO_BY_LANG[lang];
  const canonicalUrl = `${cleanBase}${getSeoPathForLang(lang)}`;
  const ogImageUrl = `${cleanBase}/og-image.png`;

  const hreflangLinks = SUPPORTED_SEO_LANGS.map((code) => {
    const cfg = SEO_BY_LANG[code];
    return `    <link rel="alternate" hreflang="${cfg.hreflang}" href="${escapeHtmlAttr(
      `${cleanBase}${getSeoPathForLang(code)}`
    )}" />`;
  });
  hreflangLinks.push(
    `    <link rel="alternate" hreflang="x-default" href="${escapeHtmlAttr(`${cleanBase}/`)}" />`
  );

  const alternateLocales = SUPPORTED_SEO_LANGS.filter((code) => code !== lang).map(
    (code) =>
      `    <meta property="og:locale:alternate" content="${SEO_BY_LANG[code].ogLocale}" />`
  );

  const jsonLd = safeJsonLdStringify(buildStructuredData(lang, cleanBase));

  return [
    `    <title>${escapeHtmlAttr(seo.title)}</title>`,
    `    <meta name="description" content="${escapeHtmlAttr(seo.description)}" />`,
    `    <meta name="keywords" content="${escapeHtmlAttr(seo.keywords)}" />`,
    `    <meta name="application-name" content="${escapeHtmlAttr(seo.siteName)}" />`,
    `    <meta name="apple-mobile-web-app-title" content="${escapeHtmlAttr(seo.appleTitle)}" />`,
    `    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />`,
    `    <link rel="canonical" href="${escapeHtmlAttr(canonicalUrl)}" />`,
    ...hreflangLinks,
    `    <meta property="og:type" content="website" />`,
    `    <meta property="og:site_name" content="${escapeHtmlAttr(seo.siteName)}" />`,
    `    <meta property="og:locale" content="${seo.ogLocale}" />`,
    ...alternateLocales,
    `    <meta property="og:url" content="${escapeHtmlAttr(canonicalUrl)}" />`,
    `    <meta property="og:title" content="${escapeHtmlAttr(seo.title)}" />`,
    `    <meta property="og:description" content="${escapeHtmlAttr(seo.description)}" />`,
    `    <meta property="og:image" content="${escapeHtmlAttr(ogImageUrl)}" />`,
    `    <meta property="og:image:width" content="1200" />`,
    `    <meta property="og:image:height" content="630" />`,
    `    <meta property="og:image:alt" content="${escapeHtmlAttr(seo.ogImageAlt)}" />`,
    `    <meta name="twitter:card" content="summary_large_image" />`,
    `    <meta name="twitter:title" content="${escapeHtmlAttr(seo.title)}" />`,
    `    <meta name="twitter:description" content="${escapeHtmlAttr(seo.description)}" />`,
    `    <meta name="twitter:image" content="${escapeHtmlAttr(ogImageUrl)}" />`,
    `    <meta name="twitter:image:alt" content="${escapeHtmlAttr(seo.ogImageAlt)}" />`,
    `    <script id="structured-data-seo" type="application/ld+json">${jsonLd}</script>`,
  ].join('\n');
}

export function buildNoscriptHtml(lang: SupportedSeoLang): string {
  const seo = SEO_BY_LANG[lang];
  const langLinks = SUPPORTED_SEO_LANGS.map((code) => {
    const cfg = SEO_BY_LANG[code];
    return `<a href="${getSeoPathForLang(code)}" hreflang="${cfg.hreflang}" style="color:#fbbf24;margin-right:12px;">${escapeHtmlAttr(cfg.nativeLabel)}</a>`;
  }).join('');

  return `<noscript>
      <main dir="${seo.dir}" lang="${seo.htmlLang}" style="max-width:720px;margin:0 auto;padding:24px;color:#e2e8f0;font-family:system-ui,sans-serif;line-height:1.6;">
        <h1>${escapeHtmlAttr(seo.noscript.heading)}</h1>
        <p>${escapeHtmlAttr(seo.noscript.summary)}</p>
        <h2>${escapeHtmlAttr(seo.noscript.erasLabel)}</h2>
        <ul>
          ${seo.noscript.eras.map((item) => `<li>${escapeHtmlAttr(item)}</li>`).join('\n          ')}
        </ul>
        <h2>${escapeHtmlAttr(seo.noscript.modesLabel)}</h2>
        <ul>
          ${seo.noscript.modes.map((item) => `<li>${escapeHtmlAttr(item)}</li>`).join('\n          ')}
        </ul>
        <p><strong>${escapeHtmlAttr(seo.noscript.languagesLabel)}:</strong> ${langLinks}</p>
        <p>${escapeHtmlAttr(seo.noscript.note)}</p>
      </main>
    </noscript>`;
}

export function injectSeoIntoHtml(
  htmlTemplate: string,
  lang: SupportedSeoLang,
  baseUrl: string
): string {
  const seo = SEO_BY_LANG[lang];
  let html = htmlTemplate.replace(
    /<html[^>]*>/i,
    `<html lang="${seo.htmlLang}" dir="${seo.dir}">`
  );

  const headBlock = buildSeoHeadHtml(lang, baseUrl);
  if (
    html.includes('<!-- SEO_HEAD_START -->') &&
    html.includes('<!-- SEO_HEAD_END -->')
  ) {
    html = html.replace(
      /<!-- SEO_HEAD_START -->[\s\S]*?<!-- SEO_HEAD_END -->/,
      `<!-- SEO_HEAD_START -->\n${headBlock}\n    <!-- SEO_HEAD_END -->`
    );
  }

  const noscriptBlock = buildNoscriptHtml(lang);
  if (
    html.includes('<!-- SEO_NOSCRIPT_START -->') &&
    html.includes('<!-- SEO_NOSCRIPT_END -->')
  ) {
    html = html.replace(
      /<!-- SEO_NOSCRIPT_START -->[\s\S]*?<!-- SEO_NOSCRIPT_END -->/,
      `<!-- SEO_NOSCRIPT_START -->\n    ${noscriptBlock}\n    <!-- SEO_NOSCRIPT_END -->`
    );
  }

  return html;
}

export function buildSitemapXml(baseUrl: string): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const lastmod = new Date().toISOString().split('T')[0];

  const alternateTags = [
    ...SUPPORTED_SEO_LANGS.map((alt) => {
      const cfg = SEO_BY_LANG[alt];
      return `    <xhtml:link rel="alternate" hreflang="${cfg.hreflang}" href="${escapeHtmlAttr(
        `${cleanBase}${getSeoPathForLang(alt)}`
      )}" />`;
    }),
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeHtmlAttr(
      `${cleanBase}/`
    )}" />`,
  ].join('\n');

  const urlEntries = SUPPORTED_SEO_LANGS.map((code) => {
    const loc = `${cleanBase}${getSeoPathForLang(code)}`;
    const priority = code === 'en' ? '1.0' : '0.9';
    return [
      '  <url>',
      `    <loc>${escapeHtmlAttr(loc)}</loc>`,
      `    <lastmod>${lastmod}</lastmod>`,
      '    <changefreq>weekly</changefreq>',
      `    <priority>${priority}</priority>`,
      alternateTags,
      '  </url>',
    ].join('\n');
  }).join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    urlEntries,
    '</urlset>',
  ].join('\n');
}

export function buildRobotsTxt(baseUrl: string): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    '',
    `Sitemap: ${cleanBase}/sitemap.xml`,
    '',
  ].join('\n');
}
