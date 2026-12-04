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
    codeLabel: string;
    codePlaceholder: string;
    unlockBtn: string;
    invalidCode: string;
    demoBtn: string;
    demoHint: string;
    howItWorksTitle: string;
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
    lockedTitle: string;
    lockedDesc: string;
    demoWatermark: string;
    qrHint: string;
    previewVerification: string;
    officialHeader: string;
    certifiesThat: string;
    honorRoll: string;
    fromCity: string;
    ageYears: string;
    reasonPrefix: string;
    issuedIn: string;
    scanVerify: string;
  };
  voice: {
    listenSanta: string;
    listenReyes: string;
    stopListening: string;
    speakingHint: string;
    unsupported: string;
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
    lockedDesc: string;
  };
  vault: {
    title: string;
    subtitle: string;
    downloadBtn: string;
    fullPackTitle: string;
    fullPackDesc: string;
    fullPackBtn: string;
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
    codePlaceholder: string;
    confirmBtn: string;
    cancelBtn: string;
    priceNote: string;
    invalidCode: string;
  };
}

export const CUSTOM_ACHIEVEMENT_VALUE = '__custom__';

export const TRANSLATIONS: Record<Lang, StudioStrings> = {
  es: {
    brandTitle: 'NorthPole & Oriente Studio',
    brandSubtitle: 'Portal Mágico de Navidad y Reyes',
    langSwitchLabel: 'Idioma',
    landing: {
      badge: 'Edición Especial Navidad & Reyes 2026',
      heroTitle: 'La magia llega a tu móvil en 45 segundos',
      heroSubtitle:
        'Sin envíos postales ni esperas. Crea certificados oficiales verificables por QR, activa el radar mágico rumbo a cualquier ciudad del mundo con carta lacrada y captura pruebas reales junto a tu árbol.',
      speedPill: 'Acceso inmediato para Papá Noel y Reyes Magos',
      priceTag: 'Pase familiar ilimitado, 14,90 €',
      codeLabel: 'Introduce tu Código Mágico',
      codePlaceholder: 'Introduce tu Código Mágico',
      unlockBtn: 'Acceder al portal',
      invalidCode: 'Código no reconocido. Revisa tu clave o prueba el Modo Demo gratuito.',
      demoBtn: 'Probar modo demo gratuito',
      demoHint: 'Explora los 4 módulos al instante con marca de agua de vista previa.',
      howItWorksTitle: 'Todo incluido en tu Centro de Magia',
      modules: {
        certTitle: 'Certificado Oficial + QR',
        certDesc: 'Diploma en pergamino con marco dorado, lacre 3D y QR verificable en vivo.',
        radarTitle: 'Radar Mundial + Carta Real',
        radarDesc: 'Mapa estelar animado rumbo a tu ciudad con sobre de terciopelo.',
        proofTitle: 'Cazador de Pruebas',
        proofDesc: 'Superpón a Papá Noel o los Reyes sobre la foto nocturna de tu árbol.',
        vaultTitle: 'Bóveda de Imprimibles',
        vaultDesc: 'Huellas mágicas, 8 etiquetas vintage con acebo y guía familiar en PDF.',
      },
    },
    header: {
      demoBadge: 'Demo',
      unlockedBadge: 'Pase Activo',
      unlockNow: 'Desbloquear HD',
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
        'durmió solito en su cama como un campeón',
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
      siblingDefaultNames: ['Sofía', 'Hugo', 'Lucía', 'Mateo'],
      maxSiblingsNote: 'Máximo 4 perfiles activos',
    },
    customAudio: {
      sectionTitle: 'Audios personalizados (opcional)',
      sectionDesc:
        'Sube desde tu móvil u ordenador tu propia música navideña o una grabación real de voz (MP3, WAV, M4A, OGG). Se guarda en tu navegador.',
      musicLabel: 'Música de fondo (Radar y Carta)',
      musicUploadBtn: 'Subir música',
      musicReplaceBtn: 'Cambiar música',
      musicDefaultTag: 'Melodía mágica integrada',
      voiceLabel: 'Voz o saludo de Papá Noel / Reyes',
      voiceUploadBtn: 'Subir audio de voz',
      voiceReplaceBtn: 'Cambiar audio',
      voiceDefaultTag: 'Narrador automático integrado',
      voiceModeLabel: 'Al pulsar "Escuchar mensaje de voz":',
      voiceModeReplace: 'Reproducir solo mi audio',
      voiceModeIntro: 'Mi saludo + lectura de la carta',
      removeBtn: 'Quitar',
      invalidFile: 'Selecciona un archivo de audio válido (MP3, WAV, M4A, OGG).',
      savedNote: 'Guardado en este dispositivo',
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
        authority: 'Archivo Real del Polo Norte',
        signature: 'Papá Noel',
        origin: 'Polo Norte · Laponia',
      },
      reyes: {
        name: 'SS. MM. los Reyes Magos',
        shortName: 'Reyes Magos',
        authority: 'Cancillería Real de Oriente (Melchor, Gaspar y Baltasar)',
        signature: 'Melchor, Gaspar y Baltasar',
        origin: 'Estrella de Oriente',
      },
    },
    cert: {
      title: 'Certificado Oficial 2026',
      subtitle: 'Listo para descargar en PDF A4 o compartir por WhatsApp.',
      generateBtn: 'Actualizar',
      downloadPng: 'Imagen WhatsApp',
      downloadPdf: 'Descargar certificado PDF',
      lockedTitle: 'Descarga HD bloqueada en Modo Demo',
      lockedDesc: 'Introduce tu código de acceso para quitar la marca de agua y exportar en máxima resolución.',
      demoWatermark: 'VISTA PREVIA · SIN VALIDAR',
      qrHint: 'Al escanear este código QR desde cualquier móvil se abre la verificación oficial en vivo.',
      previewVerification: 'Probar verificación QR',
      officialHeader: 'CERTIFICADO OFICIAL - LISTA DE NIÑOS BUENOS 2026',
      certifiesThat: 'Por orden real, se certifica solemnemente que',
      honorRoll: 'forma parte de la Lista Oficial 2026',
      fromCity: 'en la ciudad de',
      ageYears: 'años',
      reasonPrefix: 'Mérito destacado:',
      issuedIn: 'Expedido oficialmente desde',
      scanVerify: 'VERIFICACIÓN OFICIAL QR',
    },
    voice: {
      listenSanta: 'Escuchar mensaje de voz',
      listenReyes: 'Escuchar mensaje de voz',
      stopListening: 'Detener mensaje de voz',
      speakingHint: 'Leyendo mensaje en voz alta...',
      unsupported: 'Tu navegador no permite lectura en voz alta.',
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
      title: 'Cazador de Pruebas Nocturnas',
      subtitle: 'Sube una foto de tu árbol con luces bajas y coloca al visitante arrastrándolo con el dedo.',
      uploadPhoto: 'Subir foto',
      useSamplePhoto: 'Salón demo',
      flipLabel: 'Voltear',
      chooseVisitor: 'Visitante mágico',
      santaVisitor: 'Papá Noel',
      reyesVisitor: 'Reyes Magos',
      controlsTitle: 'Ajustes de realismo',
      scaleLabel: 'Tamaño',
      opacityLabel: 'Opacidad',
      warmthLabel: 'Luz cálida',
      blurLabel: 'Desenfoque',
      camOverlayLabel: 'Filtro cámara nocturna (REC)',
      dragHint: 'Arrastra al personaje directamente sobre la foto para ubicarlo junto al árbol.',
      downloadProof: 'Guardar prueba fotográfica',
      lockedDesc: 'Prueba la composición en Demo. Desbloquea tu pase para guardar sin marca de agua.',
    },
    vault: {
      title: 'Bóveda de Imprimibles',
      subtitle: 'PDFs editoriales de lujo listos para imprimir en hoja A4 en casa.',
      downloadBtn: 'Descargar hoja A4',
      fullPackTitle: 'Pack Familiar Completo (PDF de Lujo)',
      fullPackDesc:
        'Incluye todos los certificados de tus hijos, prueba nocturna enmarcada, huellas, etiquetas y guía de juegos.',
      fullPackBtn: 'Descargar pack completo PDF',
      lockedLabel: 'Modo Demo activo: desbloquea tu pase para descargar los PDFs sin marca de agua.',
      items: {
        footprintsTitle: 'Huellas Mágicas de Navidad',
        footprintsDesc: 'Siluetas recortables de botas y camellos para harina o nieve.',
        footprintsDetail: 'Hoja A4, escala real',
        tagsTitle: 'Etiquetas Reales Vintage',
        tagsDesc: '8 etiquetas rojas y doradas de Envío Exprés listas para recortar.',
        tagsDetail: 'Hoja A4, 8 diseños',
        guideTitle: 'Guía Juegos Nochebuena',
        guideDesc: '10 dinámicas mágicas para disfrutar en familia antes de las doce.',
        guideDetail: 'Hoja A4, 10 juegos',
      },
    },
    verify: {
      badge: 'Registro oficial verificado 2026',
      title: 'Lista de Honor Confirmada',
      statusApproved: 'Estado: Aprobado en Lista Oficial',
      childLabel: 'Nombre registrado',
      cityLabel: 'Ubicación verificada',
      authorityLabel: 'Emitido por',
      meritLabel: 'Mérito certificado',
      registryLabel: 'Código de archivo',
      sealNote: 'Este certificado digital cuenta con validación oficial de campaña 2026.',
      backToStudio: 'Ir al Estudio NorthPole & Oriente',
    },
    unlockModal: {
      title: 'Desbloquear Versión Completa HD',
      subtitle: 'Introduce tu código de pase familiar para quitar marcas de agua y habilitar todas las descargas.',
      codePlaceholder: 'Ej: NORTHPOLE-2026',
      confirmBtn: 'Activar Pase Familiar',
      cancelBtn: 'Seguir en Demo',
      priceNote: 'Pase Ilimitado: 14,90 € (ES) / $16.90 USD (EN).',
      invalidCode: 'Código inválido. Revísalo e inténtalo de nuevo.',
    },
  },
  en: {
    brandTitle: 'NorthPole & Oriente Studio',
    brandSubtitle: 'Royal Magic Holiday Portal',
    langSwitchLabel: 'Language',
    landing: {
      badge: 'Holiday Edition 2026',
      heroTitle: 'Deliver Christmas magic in 45 seconds',
      heroSubtitle:
        'Skip shipping delays. Create QR-verified Nice List certificates, launch a live global Santa sleigh radar straight to any city in the world, and capture realistic night-vision tree proof right from your phone.',
      speedPill: 'Instant mobile access · North Pole Express',
      priceTag: 'Unlimited Family Pass, $16.90 USD',
      codeLabel: 'Enter your Magic Code',
      codePlaceholder: 'Enter your Magic Code',
      unlockBtn: 'Enter the portal',
      invalidCode: 'Code not recognized. Check your key or try the free Demo Mode.',
      demoBtn: 'Try free demo mode',
      demoHint: 'Test all 4 interactive modules right now with preview watermarks.',
      howItWorksTitle: 'Included in your Magic Atelier',
      modules: {
        certTitle: 'Official Certificate + QR',
        certDesc: 'Gilded parchment diploma with 3D wax seal and scannable live QR.',
        radarTitle: 'Live Sleigh Radar + Letter',
        radarDesc: 'Enchanted starry tracker with a crimson velvet sealed dispatch.',
        proofTitle: 'Night Proof Catcher',
        proofDesc: 'Blend Santa leaving gifts directly onto a dark photo of your tree.',
        vaultTitle: 'Luxury Printables Vault',
        vaultDesc: 'Stardust boot stencils, 8 vintage holly gift tags, and 10 family games.',
      },
    },
    header: {
      demoBadge: 'Demo',
      unlockedBadge: 'Pass Active',
      unlockNow: 'Unlock HD',
      soundOn: 'Music ON',
      soundOff: 'Music',
      exitAccess: 'Exit',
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
      siblingDefaultNames: ['Emma', 'Oliver', 'Mia', 'Leo'],
      maxSiblingsNote: 'Up to 4 sibling profiles',
    },
    customAudio: {
      sectionTitle: 'Custom audio uploads (optional)',
      sectionDesc:
        'Upload your own festive music or a real Santa voice recording from your device (MP3, WAV, M4A, OGG). Stored locally in your browser.',
      musicLabel: 'Background music (Radar & Letter)',
      musicUploadBtn: 'Upload music',
      musicReplaceBtn: 'Replace music',
      musicDefaultTag: 'Built-in magical chimes',
      voiceLabel: 'Santa voice message or greeting',
      voiceUploadBtn: 'Upload voice audio',
      voiceReplaceBtn: 'Replace audio',
      voiceDefaultTag: 'Built-in automatic narrator',
      voiceModeLabel: 'When tapping "Listen to voice message":',
      voiceModeReplace: 'Play my audio only',
      voiceModeIntro: 'My greeting + read letter aloud',
      removeBtn: 'Remove',
      invalidFile: 'Please select a valid audio file (MP3, WAV, M4A, OGG).',
      savedNote: 'Saved on this device',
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
        authority: 'North Pole Express Official Registry',
        signature: 'Santa Claus',
        origin: 'North Pole · Arctic Circle',
      },
      reyes: {
        name: 'Santa Claus',
        shortName: 'Santa Claus',
        authority: 'North Pole Express Official Registry',
        signature: 'Santa Claus',
        origin: 'North Pole · Arctic Circle',
      },
    },
    cert: {
      title: 'Official Nice List Certificate',
      subtitle: 'Ready to print on A4/Letter or share via WhatsApp.',
      generateBtn: 'Refresh',
      downloadPng: 'Share Image',
      downloadPdf: 'Download certificate PDF',
      lockedTitle: 'HD Downloads locked in Demo Mode',
      lockedDesc: 'Enter your family pass code to remove the preview watermark and export in full resolution.',
      demoWatermark: 'PREVIEW · DEMO MODE',
      qrHint: 'Scanning this QR code on any phone opens the live official verification record.',
      previewVerification: 'Test QR Verification',
      officialHeader: 'OFFICIAL CERTIFICATE - 2026 NICE LIST',
      certifiesThat: 'By decree of the North Pole Registry, this certifies that',
      honorRoll: 'is officially confirmed on the 2026 Nice List',
      fromCity: 'residing in',
      ageYears: 'years old',
      reasonPrefix: 'Commended for:',
      issuedIn: 'Officially sealed at',
      scanVerify: 'LIVE QR VERIFICATION',
    },
    voice: {
      listenSanta: 'Listen to voice message',
      listenReyes: 'Listen to voice message',
      stopListening: 'Stop voice message',
      speakingHint: 'Reading message aloud...',
      unsupported: 'Your browser does not support voice narration.',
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
      title: 'Night Proof Catcher',
      subtitle: 'Upload a dim photo of your tree and drag Santa directly into the scene.',
      uploadPhoto: 'Upload photo',
      useSamplePhoto: 'Sample room',
      flipLabel: 'Flip side',
      chooseVisitor: 'Magic Visitor',
      santaVisitor: 'Santa placing gift',
      reyesVisitor: 'Santa Claus',
      controlsTitle: 'Nighttime realism',
      scaleLabel: 'Scale',
      opacityLabel: 'Opacity',
      warmthLabel: 'Warm glow',
      blurLabel: 'Motion blur',
      camOverlayLabel: 'Security cam HUD (REC)',
      dragHint: 'Drag Santa directly on the photo with your finger to place him beside your tree.',
      downloadProof: 'Save photo proof',
      lockedDesc: 'Preview the composition in Demo Mode. Unlock your pass to save without watermarks.',
    },
    vault: {
      title: 'Luxury Printables Vault',
      subtitle: 'Royal Magic editorial PDFs generated right on your device for home printing.',
      downloadBtn: 'Download sheet',
      fullPackTitle: 'Complete Family Pack (Luxury PDF)',
      fullPackDesc:
        'Includes every sibling certificate, framed night proof polaroid, boot stencils, tags, and games guide.',
      fullPackBtn: 'Download full pack PDF',
      lockedLabel: 'Demo Mode active: unlock your pass to download clean print-ready PDFs.',
      items: {
        footprintsTitle: 'Christmas Magic Footprints',
        footprintsDesc: 'Cut-out boot stencils to dust flour or snow across your floor.',
        footprintsDetail: 'A4 / Letter, full scale',
        tagsTitle: 'Royal Vintage Gift Tags',
        tagsDesc: '8 crimson and gold Express gift tags ready to cut and tie.',
        tagsDetail: 'Single sheet, 8 designs',
        guideTitle: 'Christmas Eve Games Guide',
        guideDesc: '10 quick family games to play together while waiting for midnight.',
        guideDetail: 'Printable sheet, 10 games',
      },
    },
    verify: {
      badge: 'Official Registry Verified 2026',
      title: 'Nice List Honor Confirmed',
      statusApproved: 'Status: Approved on Official Roll',
      childLabel: 'Registered child',
      cityLabel: 'Verified location',
      authorityLabel: 'Issued by',
      meritLabel: 'Certified merit',
      registryLabel: 'Archive ID',
      sealNote: 'This digital keepsake carries verified 2026 campaign registry credentials.',
      backToStudio: 'Open NorthPole Studio',
    },
    unlockModal: {
      title: 'Unlock Full HD Access',
      subtitle: 'Enter your Family Pass code to remove watermarks and enable crisp exports.',
      codePlaceholder: 'e.g. NORTHPOLE-2026',
      confirmBtn: 'Activate Family Pass',
      cancelBtn: 'Stay in Demo',
      priceNote: 'Unlimited Family Pass: $16.90 USD / 14,90 €.',
      invalidCode: 'Invalid code. Please check your key and try again.',
    },
  },
};
