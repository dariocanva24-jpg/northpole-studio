import type { EntityId, Lang } from '../types/studio';

export interface StudioStrings {
  brandTitle: string;
  brandSubtitle: string;
  langSwitchLabel: string;
  landing: {
    badge: string;
    heroTitle: string;
    heroSubtitle: string;
    speedPill: string;
    priceTag: string;
    guaranteePill: string;
    noSubPill: string;
    alreadyBoughtTitle: string;
    codeLabel: string;
    codePlaceholder: string;
    unlockBtn: string;
    invalidCode: string;
    refundedCode: string;
    retryCode: string;
    notConfiguredCode: string;
    demoBtn: string;
    demoHint: string;
    howItWorksTitle: string;
    faqTitle: string;
    faqItems: { q: string; a: string }[];
    modules: {
      certTitle: string;
      certDesc: string;
      radarTitle: string;
      radarDesc: string;
      proofTitle: string;
      proofDesc: string;
      vaultTitle: string;
      vaultDesc: string;
    };
  };
  header: {
    demoBadge: string;
    unlockedBadge: string;
    unlockNow: string;
    soundOn: string;
    soundOff: string;
    exitAccess: string;
  };
  profileBar: {
    title: string;
    editBtn: string;
    doneBtn: string;
    yearsShort: string;
    entityLabel: string;
    nameLabel: string;
    namePlaceholder: string;
    ageLabel: string;
    agePlaceholder: string;
    cityLabel: string;
    cityPlaceholder: string;
    achievementLabel: string;
    achievementOptions: string[];
    otherAchievementOption: string;
    customAchievementLabel: string;
    customAchievementPlaceholder: string;
    giftLabel: string;
    giftPlaceholder: string;
    adviceLabel: string;
    adviceNoneOption: string;
    adviceCustomOption: string;
    adviceOptions: string[];
    advicePlaceholder: string;
    addSiblingBtn: string;
    siblingDefaultNames: string[];
    maxSiblingsNote: string;
    removeSiblingBtn: string;
    removeSiblingConfirm: string;
    removeSiblingLast: string;
    demoEditTitle: string;
    demoEditDesc: string;
    cityNoResults: string;
  };
  customAudio: {
    sectionTitle: string;
    sectionDesc: string;
    musicLabel: string;
    musicUploadBtn: string;
    musicReplaceBtn: string;
    musicDefaultTag: string;
    voiceLabel: string;
    voiceUploadBtn: string;
    voiceReplaceBtn: string;
    voiceDefaultTag: string;
    voiceModeLabel: string;
    voiceModeReplace: string;
    voiceModeIntro: string;
    removeBtn: string;
    invalidFile: string;
    savedNote: string;
    recordBtn: string;
    recordRequesting: string;
    recordingLabel: string;
    stopRecordBtn: string;
    useRecordingBtn: string;
    discardRecordingBtn: string;
    recordMax: string;
    recordSaving: string;
    micDenied: string;
    recordUnsupported: string;
    recordEmpty: string;
    recordedFileName: string;
  };
  tabs: {
    certificate: string;
    radar: string;
    proof: string;
    vault: string;
  };
  entities: Record<
    EntityId,
    {
      name: string;
      shortName: string;
      authority: string;
      signature: string;
      origin: string;
    }
  >;
  cert: {
    title: string;
    subtitle: string;
    generateBtn: string;
    downloadPng: string;
    downloadPdf: string;
    downloadPdfLocked: string;
    downloadPngLocked: string;
    lockedTitle: string;
    lockedDesc: string;
    demoWatermark: string;
    qrHint: string;
    previewVerification: string;
    officialHeader: string;
    honorRollYear: string;
    certifiesThat: string;
    honorRoll: string;
    fromCity: string;
    ageYears: string;
    reasonPrefix: string;
    issuedIn: string;
    scanVerify: string;
    retireQrBtn: string;
    qrRetiredNote: string;
  };
  voice: {
    listenSanta: string;
    listenReyes: string;
    stopListening: string;
    speakingHint: string;
    unsupported: string;
    customVoiceHint: string;
    customVoiceHintDemo: string;
  };
  call: {
    btnSanta: string;
    btnReyes: string;
    childBtnSanta: string;
    childBtnReyes: string;
    incoming: string;
    mobileLabel: string;
    answer: string;
    decline: string;
    inCall: string;
    speaking: string;
    listening: string;
    hangUp: string;
    speakerOn: string;
    speakerOff: string;
    ended: string;
    endedNote: string;
    close: string;
  };
  radar: {
    title: string;
    subtitle: string;
    launchChildMode: string;
    parentHint: string;
    holdToExit: string;
    trackingLabel: string;
    signalOver: string;
    altitudeLabel: string;
    etaLabel: string;
    etaValue: string;
    envelopePrompt: string;
    envelopeSubtitle: string;
    envelopeButton: string;
    letterSalutation: string;
    letterBodySanta: string;
    letterBodyReyes: string;
    letterGiftLine: string;
    letterTraditionSanta: string;
    letterTraditionReyes: string;
    letterClosing: string;
    replayEnvelope: string;
  };
  proof: {
    title: string;
    subtitle: string;
    uploadPhoto: string;
    useSamplePhoto: string;
    flipLabel: string;
    chooseVisitor: string;
    santaVisitor: string;
    reyesVisitor: string;
    controlsTitle: string;
    scaleLabel: string;
    opacityLabel: string;
    warmthLabel: string;
    blurLabel: string;
    camOverlayLabel: string;
    dragHint: string;
    downloadProof: string;
    downloadProofLocked: string;
    lockedDesc: string;
  };
  vault: {
    title: string;
    subtitle: string;
    downloadBtn: string;
    fullPackTitle: string;
    fullPackDesc: string;
    fullPackBtn: string;
    fullPackBtnLocked: string;
    downloadBtnLocked: string;
    lockedLabel: string;
    items: {
      footprintsTitle: string;
      footprintsDesc: string;
      footprintsDetail: string;
      tagsTitle: string;
      tagsDesc: string;
      tagsDetail: string;
      guideTitle: string;
      guideDesc: string;
      guideDetail: string;
    };
  };
  verify: {
    badge: string;
    title: string;
    statusApproved: string;
    childLabel: string;
    cityLabel: string;
    authorityLabel: string;
    meritLabel: string;
    registryLabel: string;
    sealNote: string;
    backToStudio: string;
  };
  unlockModal: {
    title: string;
    subtitle: string;
    checkoutBtn: string;
    guaranteeLine: string;
    codeLabel: string;
    codePlaceholder: string;
    confirmBtn: string;
    cancelBtn: string;
    priceNote: string;
    invalidCode: string;
    refundedCode: string;
    retryCode: string;
    notConfiguredCode: string;
  };
}

export const CUSTOM_ACHIEVEMENT_VALUE = '__custom__';

export const TRANSLATIONS: Record<Lang, StudioStrings> = {
  es: {
    brandTitle: 'Dos Mañanas',
    brandSubtitle: '25 de diciembre y 6 de enero · Sin suscripción',
    langSwitchLabel: 'Idioma',
    landing: {
      badge: 'Navidad y Reyes 2026 · Pago único',
      heroTitle: 'Dos mañanas con su nombre dentro, en 45 segundos',
      heroSubtitle:
        'El 25 de diciembre y el 6 de enero, cada niño recibe su carta propia con voz, radar hasta su ciudad y certificado con sello y QR. Sin envíos, sin renovaciones y sin letra pequeña.',
      speedPill: 'Todos los pases incluyen 25 dic y 6 ene',
      priceTag: 'Desde 7,90 € (Pase Único) · Familiar 11,90 € hasta el 10/12 (luego 14,90 €)',
      guaranteePill: 'Garantía 30 días sin preguntas',
      noSubPill: 'Un solo pago · Sin suscripción',
      alreadyBoughtTitle: '¿Ya compraste? Activa tu clave aquí',
      codeLabel: 'Introduce tu clave de licencia',
      codePlaceholder: 'Pega tu clave de Gumroad',
      unlockBtn: 'Activar acceso',
      invalidCode: 'Clave no reconocida. Revísala en tu recibo de Gumroad o prueba el ejemplo gratis.',
      refundedCode: 'Este acceso figura como devuelto. Si es un error, contacta con soporte.',
      retryCode: 'No pudimos comprobar el código ahora por red. Inténtalo de nuevo en unos segundos.',
      notConfiguredCode: 'La validación de claves en servidor está pendiente de configurar en Cloudflare.',
      demoBtn: 'Probar ejemplo gratis (sin registro)',
      demoHint: 'Escucha la voz y mira el radar y el certificado antes de pagar.',
      howItWorksTitle: 'Qué incluye Dos Mañanas',
      faqTitle: 'Preguntas frecuentes',
      faqItems: [
        {
          q: '¿Cómo recibo y activo mi pase después de pagar?',
          a: 'Al instante. Nada más completar el pago recibirás tu clave de licencia en pantalla y también en tu correo electrónico. Solo tienes que pegarla en el recuadro «¿Ya compraste? Activa tu clave aquí» de esta misma página y se desbloquearán todos los módulos al momento, manteniendo los datos de tus peques que ya hayas cargado.',
        },
        {
          q: '¿Un solo pase sirve tanto para Papá Noel (25 dic) como para los Reyes Magos (6 ene)?',
          a: 'Sí, todos los pases incluyen ambas fechas. Podrás generar la experiencia completa de Navidad (25 de diciembre) y volver a entrar en enero para preparar la mañana de Reyes Magos (6 de enero) con Melchor, Gaspar y Baltasar sin volver a pagar.',
        },
        {
          q: '¿Tengo que descargar alguna aplicación en el móvil?',
          a: 'No. Dos Mañanas funciona directamente desde el navegador de cualquier móvil, tablet u ordenador (iPhone, Android, iPad, Windows o Mac) sin ocupar memoria ni instalar nada. Además, puedes descargar los certificados, fotos y PDFs para imprimirlos o compartirlos por WhatsApp.',
        },
        {
          q: '¿Es seguro para mis hijos? ¿Qué aparece al escanear el código QR?',
          a: 'Totalmente seguro. No pedimos apellidos, direcciones exactas ni subimos fotos de los menores a internet. El código QR verificable del Certificado de Honor muestra únicamente el nombre de pila del niño y su mérito del año para mantener la magia intacta.',
        },
        {
          q: '¿Qué pasa si tengo algún problema técnico o no es lo que esperaba?',
          a: 'Cuentas con nuestra Garantía de 30 días sin preguntas. Si tienes cualquier inconveniente técnico o el producto no cumple tus expectativas, escríbenos a nuestro correo de soporte y te devolvemos el 100 % de tu dinero.',
        },
      ],
      modules: {
        certTitle: 'Certificado con Lacre + QR',
        certDesc: 'Diploma en pergamino listo para imprimir, con QR privado (solo nombre de pila).',
        radarTitle: 'Radar + Carta con Voz',
        radarDesc: 'Ruta hasta su ciudad y carta distinta por hermano; puedes subir tu propia voz.',
        proofTitle: 'Bonus · Fotomontaje Nocturno',
        proofDesc: 'Superpón a Papá Noel o los Reyes sobre la foto de tu salón.',
        vaultTitle: 'Bonus · Imprimibles A4',
        vaultDesc: 'Huellas recortables, 8 etiquetas y guía de impresión + «qué decir si pregunta».',
      },
    },
    header: {
      demoBadge: 'Ejemplo',
      unlockedBadge: 'Acceso Activo',
      unlockNow: 'Desbloquear sin marca',
      soundOn: 'Música ON',
      soundOff: 'Música',
      exitAccess: 'Salir',
    },
    profileBar: {
      title: 'Datos del niño o niña',
      editBtn: 'Editar datos del niño',
      doneBtn: 'Listo',
      yearsShort: 'años',
      entityLabel: '¿Quién visita esta noche?',
      nameLabel: 'Nombre',
      namePlaceholder: 'Ej: Sofía',
      ageLabel: 'Edad',
      agePlaceholder: '7',
      cityLabel: 'Ciudad o pueblo (cualquier lugar del mundo)',
      cityPlaceholder: 'Ej: Mallorca, Londres, Madrid, Buenos Aires...',
      achievementLabel: 'Logro especial de 2026',
      achievementOptions: [
        'aprendió a montar en bici sin ruedines',
        'aprendió a leer sus primeros cuentos',
        'ayudó muchísimo en casa durante todo el año',
        'se esforzó con alegría en el colegio',
        'cuidó con cariño a su familia y amigos',
        'durmió toda la noche en su cama sin miedo',
        'compartió sus juguetes con generosidad',
        'demostró gran valentía ante nuevos retos',
      ],
      otherAchievementOption: 'Otro logro personalizado (escribir)...',
      customAchievementLabel: 'Escribe el logro personalizado',
      customAchievementPlaceholder: 'Ej: aprendió a nadar sin manguitos',
      giftLabel: 'Regalo que pidió (para la carta)',
      giftPlaceholder: 'Ej: un telescopio espacial',
      adviceLabel: 'Consejo especial de Papá Noel / Reyes (opcional)',
      adviceNoneOption: 'Sin consejo adicional',
      adviceCustomOption: 'Escribir consejo personalizado...',
      adviceOptions: [
        'Recuerda acostarte temprano y recoger tus juguetes cada noche.',
        'Sigue comiendo toda tu fruta y verdura con alegría.',
        'Sé muy paciente y cariñoso con tu hermano pequeño.',
        'Sigue leyendo un ratito cada día, ¡es tu superpoder!',
      ],
      advicePlaceholder: 'Ej: Recuerda recoger tu mochila antes de cenar',
      addSiblingBtn: '+ Añadir hermano/a',
      cityNoResults: 'No encontramos «{q}». Prueba a escribir solo la ciudad (por ejemplo «Salta») o toca el mapa para colocar el punto.',
      siblingDefaultNames: ['Sofía', 'Hugo', 'Lucía', 'Mateo'],
      maxSiblingsNote: 'Máximo 4 niños (hijos o nietos)',
      removeSiblingBtn: 'Quitar',
      removeSiblingConfirm: '¿Quitar a {name} de tu pase?',
      removeSiblingLast: 'Debe quedar al menos un niño en el pase.',
      demoEditTitle: 'Modo ejemplo: prueba con los datos de tu hijo',
      demoEditDesc: 'Edita el nombre, la edad, la ciudad, el logro y el regalo para ver cómo queda la carta y el certificado. Todo lo que se genera lleva la marca de agua EJEMPLO. Activa tu acceso para descargar sin marca y subir tu voz.',
    },
    customAudio: {
      sectionTitle: 'Audios personalizados (opcional)',
      sectionDesc:
        'Graba tu voz con el micrófono o sube tu propia música navideña y audios (MP3, WAV, M4A, OGG). Todo se guarda solo en tu navegador.',
      musicLabel: 'Música de fondo (Radar y Carta)',
      musicUploadBtn: 'Subir música',
      musicReplaceBtn: 'Cambiar música',
      musicDefaultTag: 'Melodía navideña integrada',
      voiceLabel: 'Voz o saludo de Papá Noel / Reyes',
      voiceUploadBtn: 'Subir audio',
      voiceReplaceBtn: 'Cambiar audio',
      voiceDefaultTag: 'Voz automática del navegador',
      voiceModeLabel: 'Al pulsar "Escuchar mensaje de voz":',
      voiceModeReplace: 'Reproducir solo mi audio',
      voiceModeIntro: 'Mi saludo + lectura de la carta',
      removeBtn: 'Quitar',
      invalidFile: 'Selecciona un archivo de audio válido (MP3, WAV, M4A, OGG).',
      savedNote: 'Guardado en este dispositivo',
      recordBtn: 'Grabar mi voz',
      recordRequesting: 'Esperando al micrófono…',
      recordingLabel: 'Grabando: habla cerca del móvil',
      stopRecordBtn: 'Detener',
      useRecordingBtn: 'Usar esta grabación',
      discardRecordingBtn: 'Repetir',
      recordMax: 'Máximo 45 segundos. Escucha la grabación antes de usarla.',
      recordSaving: 'Guardando tu voz…',
      micDenied: 'No se pudo acceder al micrófono. Permite el acceso (candado junto a la dirección) y vuelve a intentarlo.',
      recordUnsupported: 'Este navegador no permite grabar con el micrófono. Puedes subir un archivo de audio (MP3, M4A, WAV).',
      recordEmpty: 'La grabación salió vacía. Acércate al micrófono y vuelve a grabar.',
      recordedFileName: 'mi-voz-grabada',
    },
    tabs: {
      certificate: 'Certificado',
      radar: 'Radar',
      proof: 'Fotomontaje',
      vault: 'Imprimibles',
    },
    entities: {
      santa: {
        name: 'Papá Noel',
        shortName: 'Papá Noel',
        authority: 'Dos Mañanas · Correo del Polo Norte',
        signature: 'Papá Noel',
        origin: 'Polo Norte · Laponia',
      },
      reyes: {
        name: 'SS. MM. los Reyes Magos',
        shortName: 'Reyes Magos',
        authority: 'Dos Mañanas · Comitiva de Oriente',
        signature: 'Melchor, Gaspar y Baltasar',
        origin: 'Estrella de Oriente',
      },
    },
    cert: {
      title: 'Certificado con Lacre + QR',
      subtitle: 'Listo para imprimir en A4 en casa o compartir por WhatsApp.',
      generateBtn: 'Actualizar',
      downloadPng: 'Imagen WhatsApp',
      downloadPdf: 'Descargar certificado PDF',
      downloadPdfLocked: 'Activar acceso para descargar',
      downloadPngLocked: 'Activar para descargar',
      lockedTitle: 'Descarga bloqueada en modo ejemplo',
      lockedDesc: 'Modo ejemplo: el certificado se ve con marca de agua. Activa tu acceso para descargarlo en PDF o imagen, sin marca.',
      demoWatermark: 'EJEMPLO · DOS MAÑANAS',
      qrHint: 'Escanéalo y sale su nombre de pila. Nada más (sin apellidos, ciudad ni edad).',
      previewVerification: 'Probar vista del QR',
      officialHeader: 'CERTIFICADO DE HONOR',
      honorRollYear: 'Lista de Honor 2026',
      certifiesThat: 'Por orden real, se hace constar que',
      honorRoll: 'forma parte de la Lista de Honor 2026',
      fromCity: 'en',
      ageYears: 'años',
      reasonPrefix: 'Mérito destacado:',
      issuedIn: 'Emitido desde',
      scanVerify: 'VERIFICACIÓN QR PRIVADA',
      retireQrBtn: 'Retirar QR',
      qrRetiredNote: 'Registro del QR eliminado.',
    },
    voice: {
      listenSanta: 'Escuchar mensaje de voz',
      listenReyes: 'Escuchar mensaje de voz',
      stopListening: 'Detener mensaje de voz',
      speakingHint: 'Leyendo mensaje en voz alta...',
      unsupported: 'Tu navegador no permite lectura en voz alta.',
      customVoiceHint: 'Consejo: en «Editar datos» puedes grabar tu voz con el micrófono o subir un audio para que la carta suene real.',
      customVoiceHintDemo: 'Consejo: al activar tu acceso puedes grabar tu propia voz o subir un audio para que la carta suene real.',
    },
    call: {
      btnSanta: '📞 Llamada de Papá Noel',
      btnReyes: '📞 Llamada de los Reyes Magos',
      childBtnSanta: '📞 Hablar con Papá Noel',
      childBtnReyes: '📞 Hablar con los Reyes Magos',
      incoming: 'Llamada entrante…',
      mobileLabel: 'Llamada mágica',
      answer: 'Contestar',
      decline: 'Rechazar',
      inCall: 'En llamada',
      speaking: 'Hablando…',
      listening: 'Escucha con atención, {name}',
      hangUp: 'Colgar',
      speakerOn: 'Activar altavoz',
      speakerOff: 'Quitar altavoz',
      ended: 'Llamada finalizada',
      endedNote: '¡Qué bonito hablar contigo! Esta noche llega la visita. Acuéstate pronto y deja todo preparado.',
      close: 'Cerrar',
    },
    radar: {
      title: 'Radar Nocturno y Carta Real',
      subtitle: 'Activa el Modo Niño antes de dormir para entregarle el móvil sin botones de edición.',
      launchChildMode: 'Modo Niño',
      parentHint: 'Para volver al menú de padres en pantalla completa, mantén pulsado el candado 1,2 s.',
      holdToExit: 'Mantener para salir',
      trackingLabel: 'Seguimiento global en vivo',
      signalOver: 'Señal detectada rumbo a',
      altitudeLabel: 'Altitud de vuelo',
      etaLabel: 'Llegada estimada',
      etaValue: 'Esta noche, en ruta',
      envelopePrompt: 'Carta Interactiva para',
      envelopeSubtitle: 'Correo exprés certificado, Sello de Oro 2026',
      envelopeButton: 'Abrir carta real',
      letterSalutation: 'Para',
      letterBodySanta:
        'Desde las ventanas iluminadas de mi taller en el Polo Norte he seguido tus pasos este año. Me llenó de orgullo saber que tu gran mérito de este año fue:',
      letterBodyReyes:
        'Guiados por la estrella más brillante de Oriente, Melchor, Gaspar y Baltasar hemos visto con enorme alegría que tu gran mérito de este año fue:',
      letterGiftLine: 'Guardamos un lugar muy especial en nuestro equipaje recordando tu deseo de',
      letterTraditionSanta:
        'No olvides dejar un vaso de leche y unas galletas junto al árbol antes de irte a dormir.',
      letterTraditionReyes:
        'No olvides dejar tus zapatos limpios junto al árbol y un poco de agua y polvorones o turrón para que nuestros camellos repongan fuerzas esta noche.',
      letterClosing: 'Duerme con ilusión: la magia ya está en camino.',
      replayEnvelope: 'Cerrar sobre',
    },
    proof: {
      title: 'Bonus · Fotomontaje Nocturno',
      subtitle: 'Sube una foto de tu árbol con poca luz y coloca al visitante arrastrándolo con el dedo. Es un fotomontaje decorativo para imaginar la visita, no una fotografía real.',
      uploadPhoto: 'Subir foto',
      useSamplePhoto: 'Foto de ejemplo',
      flipLabel: 'Voltear',
      chooseVisitor: 'Visitante',
      santaVisitor: 'Papá Noel',
      reyesVisitor: 'Reyes Magos',
      controlsTitle: 'Ajustes de luz y sombra',
      scaleLabel: 'Tamaño',
      opacityLabel: 'Opacidad',
      warmthLabel: 'Luz cálida',
      blurLabel: 'Desenfoque',
      camOverlayLabel: 'Filtro cámara nocturna (REC)',
      dragHint: 'Arrastra al personaje directamente sobre la foto para ubicarlo junto al árbol.',
      downloadProof: 'Guardar fotomontaje',
      downloadProofLocked: 'Activar acceso para guardar',
      lockedDesc: 'Modo ejemplo: el fotomontaje se ve con marca de agua. Activa tu acceso para guardarlo sin marca.',
    },
    vault: {
      title: 'Bonus · Bóveda de Imprimibles A4',
      subtitle: 'PDFs vectoriales con marcas de corte listos para imprimir en casa.',
      downloadBtn: 'Descargar hoja A4',
      fullPackTitle: 'Pack Familiar Completo (PDF)',
      fullPackDesc:
        'Incluye los certificados con QR vectorial, fotomontaje enmarcado, huellas, etiquetas y guía de impresión.',
      fullPackBtn: 'Descargar pack completo PDF',
      lockedLabel: 'Modo ejemplo: los PDFs se generan con marca de agua. Activa tu acceso para descargarlos sin marca.',
      fullPackBtnLocked: 'Activar acceso para descargar el pack',
      downloadBtnLocked: 'Activar acceso para descargar',
      items: {
        footprintsTitle: 'Huellas Recortables',
        footprintsDesc: 'Siluetas de botas y camellos para harina o nieve.',
        footprintsDetail: 'Hoja A4, escala real',
        tagsTitle: 'Etiquetas de Regalo',
        tagsDesc: '8 etiquetas rojas y doradas listas para recortar.',
        tagsDetail: 'Hoja A4, 8 diseños',
        guideTitle: 'Guía de Impresión y Juegos',
        guideDesc: 'Papel recomendado (120–160 g/m²), 10 juegos y «qué decir si pregunta».',
        guideDetail: 'Hoja A4, guía completa',
      },
    },
    verify: {
      badge: 'Certificado válido · 2026',
      title: 'En la Lista de Honor de 2026',
      statusApproved: 'Emitido para el 25/12 o el 6/1',
      childLabel: 'Nombre de pila',
      cityLabel: 'Privacidad',
      authorityLabel: 'Emitido por',
      meritLabel: 'Protección de menores',
      registryLabel: 'Identificador',
      sealNote: 'Emitido por Dos Mañanas. Nunca se publican apellidos, ciudad ni edad.',
      backToStudio: 'Volver a Dos Mañanas',
    },
    unlockModal: {
      title: 'Activa Dos Mañanas · Un solo pago',
      subtitle: 'Elige tu opción en Gumroad (tarjeta, Apple Pay o PayPal) y recibe tu clave al instante.',
      checkoutBtn: 'Comprar ahora en Gumroad',
      guaranteeLine: 'Sin suscripción · Sin renovación · 30 días de devolución sin preguntas.',
      codeLabel: '¿Ya tienes tu clave de Gumroad?',
      codePlaceholder: 'Pega aquí tu clave de licencia',
      confirmBtn: 'Activar acceso',
      cancelBtn: 'Seguir viendo ejemplo',
      priceNote: 'Desde 7,90 € (1 niño) · 11,90 € Familiar hasta 10/12 (luego 14,90 €) · 19,90 € Casa Grande (8 niños, 2 casas).',
      invalidCode: 'Clave inválida. Revisa el recibo de Gumroad e inténtalo de nuevo.',
      refundedCode: 'Esta compra fue devuelta o reembolsada. Si es un error, contacta con soporte.',
      retryCode: 'Error temporal de conexión. No te preocupes: vuelve a intentarlo en unos segundos.',
      notConfiguredCode: 'Falta configurar el product_id de Gumroad en Cloudflare Pages.',
    },
  },
  en: {
    brandTitle: 'Dos Mañanas — Two Mornings',
    brandSubtitle: 'Dec 25 & Jan 6 · One-time payment, zero subscriptions',
    langSwitchLabel: 'Language',
    landing: {
      badge: '2026 Edition · One-time payment',
      heroTitle: 'Personalized letter, live radar & QR keepsake in 45 seconds',
      heroSubtitle:
        'No shipping delays. Every child receives a unique letter with voice narration, live city radar, and a printable QR certificate. Zero auto-renewals, zero fine print.',
      speedPill: 'Every pass includes both Dec 25 & Jan 6',
      priceTag: 'From ≈$8.90 (Single Pass) · Family ≈$13.90 until Dec 10 (then ≈$16.90)',
      guaranteePill: '30-day no-questions refund',
      noSubPill: 'One-time payment · No subscription',
      alreadyBoughtTitle: 'Already purchased? Paste your license key',
      codeLabel: 'Enter your license key',
      codePlaceholder: 'Paste your Gumroad license key',
      unlockBtn: 'Activate access',
      invalidCode: 'Key not recognized. Check your Gumroad receipt or try the free sample.',
      refundedCode: 'This license was refunded. If this is an error, please contact support.',
      retryCode: 'Temporary network issue checking your key. Please retry in a few seconds.',
      notConfiguredCode: 'Gumroad product_id is pending configuration in Cloudflare Pages.',
      demoBtn: 'Try free sample (no sign-up)',
      demoHint: 'Hear the voice and preview the radar and certificate before you pay.',
      howItWorksTitle: 'What is included in Dos Mañanas',
      faqTitle: 'Frequently asked questions',
      faqItems: [
        {
          q: 'How do I receive and activate my pass after paying?',
          a: "Instantly. As soon as you complete your payment you'll see your license key on screen and also receive it by email. Just paste it into the 'Already bought? Activate your key here' box on this page and every module unlocks right away, keeping the details of your little ones that you've already entered.",
        },
        {
          q: 'Does one pass work for both Santa (Dec 25) and the Three Kings (Jan 6)?',
          a: 'Yes, every pass includes both dates. You can create the full Christmas experience (December 25) and come back in January to prepare the Three Kings morning (January 6) with Melchior, Caspar and Balthazar — no extra payment.',
        },
        {
          q: 'Do I need to download an app on my phone?',
          a: 'No. Dos Mañanas runs straight in the browser of any phone, tablet or computer (iPhone, Android, iPad, Windows or Mac) with nothing to install. You can also download the certificates, photos and PDFs to print them or share them on WhatsApp.',
        },
        {
          q: 'Is it safe for my children? What shows when I scan the QR code?',
          a: "Completely safe. We never ask for surnames or exact addresses, and children's photos are never uploaded to the internet. The verifiable QR code on the Honor Certificate shows only the child's first name and their achievement of the year, keeping the magic intact.",
        },
        {
          q: 'What if I have a technical problem or it is not what I expected?',
          a: "You're covered by our 30-day no-questions-asked guarantee. If you run into any technical issue or the product doesn't meet your expectations, write to our support email and we'll refund 100% of your money.",
        },
      ],
      modules: {
        certTitle: 'Wax-Seal Certificate + QR',
        certDesc: 'Print-ready parchment keepsake with privacy-safe QR (first name only).',
        radarTitle: 'Live Radar + Voice Letter',
        radarDesc: 'Animated route to your city & unique wording per sibling; upload your own voice.',
        proofTitle: 'Bonus · Night Photo Composite',
        proofDesc: 'Place Santa directly beside your tree on any living room photo.',
        vaultTitle: 'Bonus · Printable A4/Letter PDFs',
        vaultDesc: 'Boot stencils, 8 gift tags & 1-page print guide + "what to say if they ask".',
      },
    },
    header: {
      demoBadge: 'Sample',
      unlockedBadge: 'Access Active',
      unlockNow: 'Unlock Clean Exports',
      soundOn: 'Music ON',
      soundOff: 'Music',
      exitAccess: 'Sign out',
    },
    profileBar: {
      title: "Child's profile",
      editBtn: 'Edit child details',
      doneBtn: 'Done',
      yearsShort: 'yrs',
      entityLabel: 'Official Sender',
      nameLabel: "Child's first name",
      namePlaceholder: 'e.g. Emma',
      ageLabel: 'Age',
      agePlaceholder: '7',
      cityLabel: 'City or town (anywhere in the world)',
      cityPlaceholder: 'e.g. London, Mallorca, New York, Tokyo...',
      achievementLabel: '2026 Special Achievement',
      achievementOptions: [
        'learned to ride a bike without training wheels',
        'started reading chapter books all on their own',
        'helped at home with kindness all year',
        'worked hard and stayed curious at school',
        'shared generously with family and friends',
        'slept bravely through the night in their own bed',
        'looked after younger kids and pets with care',
        'showed real courage trying brand-new things',
      ],
      otherAchievementOption: 'Other custom achievement (type your own)...',
      customAchievementLabel: 'Write custom achievement',
      customAchievementPlaceholder: 'e.g. learned to swim across the pool',
      giftLabel: 'Wished gift (for the letter)',
      giftPlaceholder: 'e.g. a stargazing telescope',
      adviceLabel: 'Special Santa Advice (optional)',
      adviceNoneOption: 'No extra advice',
      adviceCustomOption: 'Write custom advice...',
      adviceOptions: [
        'Remember to go to bed on time and tidy up your toys.',
        'Keep eating all your fruits and vegetables happily.',
        'Be extra patient and kind with your little sibling.',
        'Keep reading a little bit every day—it is your superpower!',
      ],
      advicePlaceholder: 'e.g. Remember to pack your school bag before dinner',
      addSiblingBtn: '+ Add sibling',
      cityNoResults: 'We could not find "{q}". Try typing only the town name (for example "Salta") or tap the map to place the pin.',
      siblingDefaultNames: ['Emma', 'Oliver', 'Mia', 'Leo'],
      maxSiblingsNote: 'Up to 4 children (kids or grandkids)',
      removeSiblingBtn: 'Remove',
      removeSiblingConfirm: 'Remove {name} from your pass?',
      removeSiblingLast: 'At least one child must remain on the pass.',
      demoEditTitle: 'Sample mode: try it with your child’s details',
      demoEditDesc: 'Edit name, age, city, achievement and gift to preview the letter and certificate. Everything generated carries the SAMPLE watermark. Activate access to download clean files and upload your voice.',
    },
    customAudio: {
      sectionTitle: 'Custom audio uploads (optional)',
      sectionDesc:
        'Record your voice with the microphone or upload your own festive music and audio (MP3, WAV, M4A, OGG). Everything is stored locally in your browser.',
      musicLabel: 'Background music (Radar & Letter)',
      musicUploadBtn: 'Upload music',
      musicReplaceBtn: 'Replace music',
      musicDefaultTag: 'Built-in magical chimes',
      voiceLabel: 'Santa voice message or greeting',
      voiceUploadBtn: 'Upload audio',
      voiceReplaceBtn: 'Replace audio',
      voiceDefaultTag: 'Built-in browser voice',
      voiceModeLabel: 'When tapping "Listen to voice message":',
      voiceModeReplace: 'Play my audio only',
      voiceModeIntro: 'My greeting + read letter aloud',
      removeBtn: 'Remove',
      invalidFile: 'Please select a valid audio file (MP3, WAV, M4A, OGG).',
      savedNote: 'Saved on this device',
      recordBtn: 'Record my voice',
      recordRequesting: 'Waiting for microphone…',
      recordingLabel: 'Recording: speak close to the phone',
      stopRecordBtn: 'Stop',
      useRecordingBtn: 'Use this recording',
      discardRecordingBtn: 'Re-record',
      recordMax: 'Up to 45 seconds. Listen to the recording before using it.',
      recordSaving: 'Saving your voice…',
      micDenied: 'We could not access the microphone. Allow access (padlock next to the address) and try again.',
      recordUnsupported: 'This browser cannot record from the microphone. You can upload an audio file (MP3, M4A, WAV) instead.',
      recordEmpty: 'The recording came out empty. Get closer to the microphone and try again.',
      recordedFileName: 'my-recorded-voice',
    },
    tabs: {
      certificate: 'Certificate',
      radar: 'Live Radar',
      proof: 'Photo Proof',
      vault: 'Printables',
    },
    entities: {
      santa: {
        name: 'Santa Claus',
        shortName: 'Santa Claus',
        authority: 'Dos Mañanas — North Pole Dispatch',
        signature: 'Santa Claus',
        origin: 'North Pole · Arctic Circle',
      },
      reyes: {
        name: 'Santa Claus',
        shortName: 'Santa Claus',
        authority: 'Dos Mañanas — North Pole Dispatch',
        signature: 'Santa Claus',
        origin: 'North Pole · Arctic Circle',
      },
    },
    cert: {
      title: 'Wax-Seal Certificate + QR',
      subtitle: 'Ready to print at home or share via WhatsApp.',
      generateBtn: 'Refresh',
      downloadPng: 'Share Image',
      downloadPdf: 'Download certificate PDF',
      downloadPdfLocked: 'Activate access to download',
      downloadPngLocked: 'Activate to download',
      lockedTitle: 'Downloads locked in sample mode',
      lockedDesc: 'Sample mode: the certificate shows a watermark. Activate access to download it as PDF or image, without watermark.',
      demoWatermark: 'SAMPLE · DOS MAÑANAS',
      qrHint: 'Scan it to see their first name only—never surname, city, or age.',
      previewVerification: 'Test QR View',
      officialHeader: 'NICE LIST KEEPSAKE CERTIFICATE',
      honorRollYear: '2026 Honor List',
      certifiesThat: 'This certifies with joy that',
      honorRoll: 'is on the 2026 Honor List',
      fromCity: 'in',
      ageYears: 'years old',
      reasonPrefix: 'Commended for:',
      issuedIn: 'Issued from',
      scanVerify: 'PRIVATE QR CHECK',
      retireQrBtn: 'Delete QR',
      qrRetiredNote: 'QR record deleted.',
    },
    voice: {
      listenSanta: 'Listen to voice message',
      listenReyes: 'Listen to voice message',
      stopListening: 'Stop voice message',
      speakingHint: 'Reading message aloud...',
      unsupported: 'Your browser does not support voice narration.',
      customVoiceHint: 'Tip: under "Edit child details" you can record your own voice with the microphone or upload an audio file.',
      customVoiceHintDemo: 'Tip: once you activate access you can record your own voice or upload an audio file so the letter sounds real.',
    },
    call: {
      btnSanta: '📞 Call from Santa Claus',
      btnReyes: '📞 Call from Santa Claus',
      childBtnSanta: '📞 Talk to Santa',
      childBtnReyes: '📞 Talk to Santa',
      incoming: 'Incoming call…',
      mobileLabel: 'Magic call',
      answer: 'Answer',
      decline: 'Decline',
      inCall: 'On call',
      speaking: 'Speaking…',
      listening: 'Listen carefully, {name}',
      hangUp: 'Hang up',
      speakerOn: 'Turn speaker on',
      speakerOff: 'Turn speaker off',
      ended: 'Call ended',
      endedNote: 'How lovely to talk to you! The visit arrives tonight. Go to bed early and get everything ready.',
      close: 'Close',
    },
    radar: {
      title: 'Live Sleigh Radar & Royal Dispatch',
      subtitle: 'Switch to full-screen Child Mode before handing over your phone at bedtime.',
      launchChildMode: 'Child Mode',
      parentHint: 'Parent tip: press and hold the top-left lock icon for 1.2s to return to parent controls.',
      holdToExit: 'Hold to exit',
      trackingLabel: 'Live Global Telemetry',
      signalOver: 'Signal locked heading to',
      altitudeLabel: 'Flight altitude',
      etaLabel: 'Estimated arrival',
      etaValue: 'Tonight, inbound',
      envelopePrompt: 'Interactive Letter for',
      envelopeSubtitle: 'North Pole Express, Gold Seal 2026',
      envelopeButton: 'Open royal letter',
      letterSalutation: 'Dearest',
      letterBodySanta:
        'From the warm glowing windows of my North Pole workshop, we have been watching your bright year unfold. It made the elves and me so proud to hear that you',
      letterBodyReyes:
        'From the warm glowing windows of my North Pole workshop, we have been watching your bright year unfold. It made the elves and me so proud to hear that you',
      letterGiftLine: 'I have set aside a special spot on the sleigh remembering your wish for',
      letterTraditionSanta:
        "Don't forget to leave a glass of milk and some cookies beside the tree before you go to sleep.",
      letterTraditionReyes:
        "Don't forget to leave a glass of milk and some cookies beside the tree before you go to sleep.",
      letterClosing: 'Sleep soundly tonight. Magic arrives when the house grows quiet.',
      replayEnvelope: 'Seal again',
    },
    proof: {
      title: 'Bonus · Night Photo Composite',
      subtitle: 'Upload a dim photo of your tree and drag Santa directly into the scene.',
      uploadPhoto: 'Upload photo',
      useSamplePhoto: 'Sample photo',
      flipLabel: 'Flip side',
      chooseVisitor: 'Visitor',
      santaVisitor: 'Santa Claus',
      reyesVisitor: 'Three Wise Men',
      controlsTitle: 'Lighting & shadow',
      scaleLabel: 'Scale',
      opacityLabel: 'Opacity',
      warmthLabel: 'Warm glow',
      blurLabel: 'Motion blur',
      camOverlayLabel: 'Security cam HUD (REC)',
      dragHint: 'Drag the visitor directly on the photo with your finger to place them beside your tree.',
      downloadProof: 'Save photo composite',
      downloadProofLocked: 'Activate access to save',
      lockedDesc: 'Sample mode: the photo composite shows a watermark. Activate access to save it without watermark.',
    },
    vault: {
      title: 'Bonus · Printable A4/Letter PDFs',
      subtitle: 'Vector PDFs with crop marks generated locally on your device.',
      downloadBtn: 'Download sheet',
      fullPackTitle: 'Complete Family Pack (PDF)',
      fullPackDesc:
        'Includes vector-QR certificates, framed night photo, boot stencils, tags, and print/games guide.',
      fullPackBtn: 'Download full pack PDF',
      lockedLabel: 'Sample mode: PDFs are generated with a watermark. Activate access to download them without watermark.',
      fullPackBtnLocked: 'Activate access to download the pack',
      downloadBtnLocked: 'Activate access to download',
      items: {
        footprintsTitle: 'Cut-Out Boot Stencils',
        footprintsDesc: 'Cut-out boot stencils to dust flour or snow across your floor.',
        footprintsDetail: 'A4 / Letter, full scale',
        tagsTitle: 'Vintage Gift Tags',
        tagsDesc: '8 crimson and gold gift tags ready to cut and tie.',
        tagsDetail: 'Single sheet, 8 designs',
        guideTitle: 'Print & Games Guide',
        guideDesc: '120–160 gsm paper tips, 10 games & "what to say if they ask".',
        guideDetail: 'Printable sheet, full guide',
      },
    },
    verify: {
      badge: 'Valid Certificate · 2026',
      title: 'On the 2026 Honor List',
      statusApproved: 'Issued for Dec 25 or Jan 6',
      childLabel: 'First name on record',
      cityLabel: 'Privacy',
      authorityLabel: 'Issued by',
      meritLabel: 'Child protection',
      registryLabel: 'ID',
      sealNote: 'Issued by Dos Mañanas. Surname, city, and age are never published.',
      backToStudio: 'Back to Dos Mañanas',
    },
    unlockModal: {
      title: 'Unlock Dos Mañanas · One-time payment',
      subtitle: 'Choose your option on Gumroad (Card, Apple Pay, or PayPal) and get your key instantly.',
      checkoutBtn: 'Buy now on Gumroad',
      guaranteeLine: 'No subscription · No renewal · 30-day no-questions refund.',
      codeLabel: 'Already have your Gumroad license key?',
      codePlaceholder: 'Paste your license key here',
      confirmBtn: 'Activate access',
      cancelBtn: 'Keep viewing sample',
      priceNote: 'From ≈$8.90 (1 child) · ≈$13.90 Family until Dec 10 (then ≈$16.90) · ≈$22.90 Big House (8 kids, 2 homes).',
      invalidCode: 'Invalid key. Please check your Gumroad receipt and try again.',
      refundedCode: 'This purchase was refunded. If this is an error, please contact support.',
      retryCode: 'Temporary network error. Please try again in a few seconds.',
      notConfiguredCode: 'Gumroad product_id is pending configuration in Cloudflare Pages.',
    },
  },
};
