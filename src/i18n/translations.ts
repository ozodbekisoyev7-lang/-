import type { Lang } from '../types/pharma';

export interface TranslationDict {
  brand: string;
  brandSub: string;
  simBadge: string;
  nav: {
    warehouse: string;
    scanner: string;
    medicines: string;
    orders: string;
    transport: string;
    suppliers: string;
    pharmacies: string;
    reports: string;
    log: string;
  };
  controls: {
    start: string;
    pause: string;
    reset: string;
    speed: string;
    simClock: string;
    running: string;
    paused: string;
  };
  warehouse: {
    title: string;
    subtitle: string;
    receiving: string;
    conveyor: string;
    scanner: string;
    ambientZone: string;
    coldRoom: string;
    coldTemp: string;
    loadingBay: string;
    chargingDock: string;
    robotsTitle: string;
    robotStates: {
      idle: string;
      busy: string;
      charging: string;
      fault: string;
    };
    battery: string;
    completed: string;
    carrying: string;
    yielding: string;
    triggerFault: string;
    repairRobot: string;
    sendCharge: string;
    quickActions: string;
    newInbound: string;
    newOutbound: string;
    dispatchFleet: string;
    activeAlerts: string;
    expiredBlocked: string;
    nearExpiryCount: string;
    lowStockCount: string;
    legend: string;
    scanningBox: string;
    noScanActive: string;
    view2d: string;
    view3d: string;
    resetView: string;
    followRobot: string;
    followingRobot: string;
    stopFollow: string;
    hint3d: string;
    shelfInfoTitle: string;
    zoneAmbient: string;
    zoneCold: string;
    storedMedicines: string;
    shelfEmpty: string;
    capacity: string;
    totalStock: string;
    currentTask: string;
    closePanel: string;
    phaseToPickup: string;
    phasePicking: string;
    phaseToDrop: string;
    phaseDropping: string;
    truckPark: string;
  };
  scanner: {
    title: string;
    subtitle: string;
    scanTab: string;
    labelsTab: string;
    modeInbound: string;
    modeOutbound: string;
    inboundHint: string;
    outboundHint: string;
    methodCamera: string;
    methodManual: string;
    sampleScanBtn: string;
    cameraStart: string;
    cameraStop: string;
    cameraActive: string;
    cameraError: string;
    cameraUnsupported: string;
    manualPlaceholder: string;
    manualSubmit: string;
    scanningNow: string;
    readyPrompt: string;
    resultTitle: string;
    warningsTitle: string;
    qtyLabel: string;
    pharmacyLabel: string;
    confirmInbound: string;
    confirmOutbound: string;
    openWarehouse: string;
    inboundDispatched: string;
    outboundDispatched: string;
    outboundBlocked: string;
    verifyTitle: string;
    verifyHint: string;
    verifyPlaceholder: string;
    verifyBtn: string;
    verifyMatch: string;
    verifyMismatch: string;
    verifyQuickMatch: string;
    verifyQuickMismatch: string;
    verifyPending: string;
    verifyClear: string;
    notFoundTitle: string;
    notFoundDesc: string;
    registerTitle: string;
    registerBtn: string;
    labelsTitle: string;
    labelsSubtitle: string;
    printAll: string;
    printOne: string;
    downloadPng: string;
    noCodeMatch: string;
    expectedCode: string;
    scannedCode: string;
  };
  crud: {
    add: string;
    edit: string;
    delete: string;
    save: string;
    cancel: string;
    confirmDelete: string;
    addMedicine: string;
    editMedicine: string;
    addPharmacy: string;
    editPharmacy: string;
    addVehicle: string;
    editVehicle: string;
    fields: {
      code: string;
      name: string;
      form: string;
      batch: string;
      expiryDate: string;
      storageTemp: string;
      quantity: string;
      minStock: string;
      boxWeightKg: string;
      boxVolumeL: string;
      shelfId: string;
      ageRestriction: string;
      pregnancyWarning: string;
      district: string;
      demandKg: string;
      demandVolumeL: string;
      requiresCold: string;
      plate: string;
      refrigerated: string;
      capacityKg: string;
      capacityVolumeL: string;
      fuelType: string;
      fuelPer100Km: string;
      address: string;
      phone: string;
      email: string;
      contactPerson: string;
      workingHours: string;
    };
    actions: string;
    autoAssign: string;
    savedOk: string;
    deletedOk: string;
  };
  medicines: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    allForms: string;
    allTemps: string;
    allStatuses: string;
    forms: {
      tablet: string;
      capsule: string;
      ampoule: string;
      syrup: string;
    };
    temps: {
      cold: string;
      ambient: string;
    };
    statuses: {
      ok: string;
      low: string;
      nearExpiry: string;
      expired: string;
    };
    cols: {
      code: string;
      name: string;
      form: string;
      batch: string;
      expiry: string;
      temp: string;
      qty: string;
      dimensions: string;
      shelf: string;
      status: string;
    };
    card: {
      details: string;
      sampleTag: string;
      ageRestriction: string;
      pregnancyWarning: string;
      weight: string;
      volume: string;
      minStock: string;
      queueInbound: string;
      queueOutbound: string;
      close: string;
      blockedExpired: string;
    };
  };
  orders: {
    title: string;
    subtitle: string;
    inboundTab: string;
    outboundTab: string;
    allTab: string;
    createInbound: string;
    createOutbound: string;
    selectMedicine: string;
    selectPharmacy: string;
    quantity: string;
    submitInbound: string;
    submitOutbound: string;
    fefoHint: string;
    statuses: {
      queued: string;
      scanning: string;
      assigned: string;
      inProgress: string;
      completed: string;
      blocked: string;
    };
    cols: {
      id: string;
      type: string;
      medicine: string;
      qty: string;
      batch: string;
      shelf: string;
      robot: string;
      status: string;
      duration: string;
    };
    types: {
      inbound: string;
      outbound: string;
    };
    empty: string;
    blockedReason: string;
    coldNote: string;
  };
  transport: {
    title: string;
    subtitle: string;
    mapTitle: string;
    warehouseLabel: string;
    optimizeBtn: string;
    startTrips: string;
    algorithmNote: string;
    fleetTitle: string;
    tripsTitle: string;
    pharmaciesTitle: string;
    refrigerated: string;
    ambient: string;
    fuelTypes: {
      diesel: string;
      petrol: string;
      cng: string;
    };
    cols: {
      vehicle: string;
      stops: string;
      distance: string;
      time: string;
      fuel: string;
      cost: string;
      fill: string;
      status: string;
    };
    tripStatuses: {
      planned: string;
      enRoute: string;
      delivered: string;
    };
    coldBadge: string;
    demand: string;
    capacity: string;
    consumption: string;
    noTrips: string;
    units: {
      km: string;
      min: string;
      liters: string;
      m3: string;
      uzs: string;
      kg: string;
      vol: string;
    };
    modeView: string;
    modeAddPharmacy: string;
    modeMoveWarehouse: string;
    clickMapAddHint: string;
    clickMapMoveHint: string;
    dragHint: string;
    fitMap: string;
    osrmLoading: string;
    osrmError: string;
    offlineError: string;
    tileError: string;
    retryBtn: string;
    routeSourceOsrm: string;
    routeSourceFallback: string;
    editWarehouse: string;
    warehouseCoords: string;
    coordinates: string;
    moveOnMap: string;
    stopOrder: string;
    roadRoute: string;
  };
  reports: {
    title: string;
    subtitle: string;
    kpi: {
      avgPickTime: string;
      totalDistance: string;
      avgFill: string;
      fuelCost: string;
      errorsPrevented: string;
    };
    compareTitle: string;
    compareSubtitle: string;
    manualCol: string;
    autoCol: string;
    diffCol: string;
    metrics: {
      pickTime: string;
      dailyDistance: string;
      fuelCost: string;
      errorCount: string;
      laborCost: string;
      fillRate: string;
      ordersPerHour: string;
    };
    charts: {
      pickTimeTitle: string;
      costBreakdownTitle: string;
      errorsTitle: string;
      manualLabel: string;
      autoLabel: string;
    };
    assumptionsTitle: string;
    assumptionsSubtitle: string;
    resetDefaults: string;
    fields: {
      dieselPrice: string;
      petrolPrice: string;
      cngPrice: string;
      robotSpeed: string;
      truckSpeed: string;
      manualPickSec: string;
      autoPickSec: string;
      manualErrorPct: string;
      autoErrorPct: string;
      staffHourly: string;
      nearExpiryDays: string;
      lowStock: string;
    };
  };
  log: {
    title: string;
    subtitle: string;
    all: string;
    exportCsv: string;
    clearLog: string;
    categories: {
      inbound: string;
      outbound: string;
      robot: string;
      transport: string;
      alert: string;
      system: string;
    };
    empty: string;
    staffTitle: string;
    staffSubtitle: string;
    roles: {
      receiving: string;
      robotOps: string;
      outbound: string;
      assistant: string;
      pharmacist: string;
      manager: string;
    };
    roleSummary: string;
  };
  messages: {
    systemReady: string;
    simStarted: string;
    simPaused: string;
    simReset: string;
    inboundCreated: string;
    outboundCreated: string;
    outboundBlocked: string;
    robotAssignedIn: string;
    robotAssignedOut: string;
    inboundDone: string;
    outboundDone: string;
    robotFault: string;
    robotRepaired: string;
    robotCharging: string;
    lowBattery: string;
    routesOptimized: string;
    tripsDispatched: string;
    tripsCompleted: string;
    nearExpiryWarn: string;
    lowStockWarn: string;
    verifiedOk: string;
    verifiedFail: string;
    medicineAdded: string;
    medicineUpdated: string;
    medicineDeleted: string;
    pharmacyAdded: string;
    pharmacyUpdated: string;
    pharmacyDeleted: string;
    warehouseMoved: string;
    osrmFailed: string;
    vehicleAdded: string;
    vehicleUpdated: string;
    vehicleDeleted: string;
    supplierAdded: string;
    supplierUpdated: string;
    supplierDeleted: string;
  };
  suppliers: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    addBtn: string;
    editTitle: string;
    addTitle: string;
    empty: string;
    noResults: string;
    fictionalNote: string;
    cols: {
      company: string;
      contact: string;
      phone: string;
      email: string;
      address: string;
      medicines: string;
      lastDelivery: string;
    };
    fields: {
      companyName: string;
      contactPerson: string;
      phone: string;
      email: string;
      address: string;
      medicinesSupplied: string;
      medicinesHint: string;
      lastDeliveryDate: string;
    };
    stats: {
      total: string;
      coldCapable: string;
      recentDeliveries: string;
    };
  };
  pharmaciesDir: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    addBtn: string;
    empty: string;
    noResults: string;
    fictionalNote: string;
    cardTitle: string;
    openCard: string;
    viewOnMap: string;
    deliveryStatus: string;
    deliveryStatuses: {
      planned: string;
      enRoute: string;
      delivered: string;
      unassigned: string;
    };
    assignedVehicle: string;
    stopNumber: string;
    orderHistory: string;
    noOrders: string;
    fields: {
      address: string;
      phone: string;
      email: string;
      contactPerson: string;
      workingHours: string;
      demand: string;
      tempMode: string;
      coordinates: string;
    };
    coldRequired: string;
    ambientOnly: string;
    ordersCount: string;
    totalBoxes: string;
    showDetails: string;
  };
  assistant: {
    buttonLabel: string;
    title: string;
    subtitle: string;
    placeholder: string;
    send: string;
    clear: string;
    close: string;
    welcome: string;
    safetyNotice: string;
    thinking: string;
    quickPrompts: string[];
    errorMissingKey: string;
    errorRateLimit: string;
    errorApiKey: string;
    errorGeneric: string;
    retry: string;
  };
}

export const TRANSLATIONS: Record<Lang, TranslationDict> = {
  uz: {
    brand: 'MedFlow Toshkent',
    brandSub: 'Avtomatlashtirilgan dori ombori',
    simBadge: 'Toshkent logistika tizimi',
    nav: {
      warehouse: 'Ombor xaritasi',
      scanner: 'Skaner',
      medicines: 'Dorilar',
      orders: 'Buyurtmalar',
      transport: 'Transport',
      suppliers: 'Ta’minotchilar',
      pharmacies: 'Dorixonalar',
      reports: 'Hisobot',
      log: 'Jurnal',
    },
    controls: {
      start: 'Ishni boshlash',
      pause: "To'xtatish",
      reset: 'Qayta boshlash',
      speed: 'Tezlik',
      simClock: 'Vaqt',
      running: 'Ishlamoqda',
      paused: "To'xtatilgan",
    },
    warehouse: {
      title: 'Ombor xaritasi',
      subtitle: 'Avtomatlashtirilgan saralash, 4 ta robot va 2–8 °C sovuq kamera',
      receiving: 'Qabul joyi',
      conveyor: 'Konveyer',
      scanner: 'Kod skaneri',
      ambientZone: 'Oddiy javonlar (15–25 °C)',
      coldRoom: 'Sovuq kamera',
      coldTemp: '2–8 °C',
      loadingBay: 'Yuklash joyi',
      chargingDock: 'Quvvatlash joyi',
      robotsTitle: 'Robotlar holati',
      robotStates: {
        idle: "Bo'sh",
        busy: 'Band',
        charging: 'Quvvat olmoqda',
        fault: 'Nosoz',
      },
      battery: 'Quvvat',
      completed: 'Bajarilgan',
      carrying: 'Yuk',
      yielding: "Yo'l bermoqda",
      triggerFault: 'Nosozlik',
      repairRobot: 'Tuzatish',
      sendCharge: 'Quvvatlash',
      quickActions: 'Tezkor boshqaruv',
      newInbound: 'Kirim skanerlash',
      newOutbound: 'Chiqim (FEFO)',
      dispatchFleet: 'Marshrut tuzish',
      activeAlerts: 'Faol ogohlantirishlar',
      expiredBlocked: "Muddati o'tgan (bloklangan)",
      nearExpiryCount: 'Muddati yaqin',
      lowStockCount: 'Kam qolgan',
      legend: 'Belgi izohi',
      scanningBox: 'Skanerlanmoqda',
      noScanActive: 'Konveyer kutish rejimida',
      view2d: '2D',
      view3d: '3D',
      resetView: 'Boshlang‘ich ko‘rinish',
      followRobot: 'Robotni kuzatish',
      followingRobot: 'Kuzatilmoqda',
      stopFollow: 'Kuzatishni to‘xtatish',
      hint3d: 'Aylantirish: suring · Yaqinlashtirish: g‘ildirak / chimchilash · Bosish: robot yoki javon',
      shelfInfoTitle: 'Javon ma‘lumotlari',
      zoneAmbient: 'Oddiy zona (15–25 °C)',
      zoneCold: 'Sovuq kamera (2–8 °C)',
      storedMedicines: 'Saqlanayotgan dorilar',
      shelfEmpty: 'Bu javon hozircha bo‘sh',
      capacity: 'Sig‘im',
      totalStock: 'Jami quti',
      currentTask: 'Joriy vazifa',
      closePanel: 'Yopish',
      phaseToPickup: 'Quti olishga bormoqda',
      phasePicking: 'Qutini ko‘tarmoqda',
      phaseToDrop: 'Qutini yetkazmoqda',
      phaseDropping: 'Qutini joylashtirmoqda',
      truckPark: 'Yetkazish mashinalari',
    },
    scanner: {
      title: 'Shtrix-kod va DataMatrix skaner',
      subtitle: 'Kamera, qo‘lda/USB skaner orqali tezkor qabul, chiqim va tekshiruv',
      scanTab: 'Skanerlash',
      labelsTab: 'DataMatrix yorliqlar',
      modeInbound: 'Kirim',
      modeOutbound: 'Chiqim',
      inboundHint: 'Tizim harorat va shaklga qarab javonni o‘zi tanlaydi va robotni yuboradi.',
      outboundHint: 'Kerakli dori va sonni belgilang — robot olib chiqadi, keyin kod tekshiriladi.',
      methodCamera: 'Kamera',
      methodManual: 'Qo‘lda / USB skaner',
      sampleScanBtn: 'Namunaviy skanerlash',
      cameraStart: 'Kamerani yoqish',
      cameraStop: 'Kamerani o‘chirish',
      cameraActive: 'Kamerani kodga yo‘naltiring',
      cameraError: 'Kameraga ruxsat berilmadi yoki kamera topilmadi.',
      cameraUnsupported: 'Bu brauzerda kamera skanerlash mavjud emas.',
      manualPlaceholder: 'Kod (UZ-1001), seriya yoki DataMatrix matni…',
      manualSubmit: 'Tekshirish',
      scanningNow: 'Lazer skanerlash bajarilmoqda…',
      readyPrompt: 'Qutini kamera oldiga tuting yoki kodni kiriting.',
      resultTitle: 'Dori kartochkasi',
      warningsTitle: 'Ogohlantirishlar',
      qtyLabel: 'Quti soni',
      pharmacyLabel: 'Dorixona',
      confirmInbound: 'Javonga joylash (robot)',
      confirmOutbound: 'Olib chiqish (FEFO robot)',
      openWarehouse: 'Ombor xaritasini ochish',
      inboundDispatched: 'Buyurtma yaratildi va robot javonga yo‘naltirildi',
      outboundDispatched: 'Robot chiqim qutisini olib kelmoqda — pastda kodni tekshiring',
      outboundBlocked: 'Muddati o‘tgan dori chiqimga chiqarilmaydi',
      verifyTitle: 'Chiqim tekshiruv skaneri',
      verifyHint: 'Olib chiqilgan qutining kodini skanerlab, buyurtma kodi bilan solishtiring.',
      verifyPlaceholder: 'Tekshirish uchun kod kiriting yoki USB skaner bilan o‘qing…',
      verifyBtn: 'Solishtirish',
      verifyMatch: 'Tasdiqlandi: kod mos keldi',
      verifyMismatch: 'Xatolik: noto‘g‘ri dori kodi! Chiqim to‘xtatildi.',
      verifyQuickMatch: 'Mos kod bilan tekshirish',
      verifyQuickMismatch: 'Boshqa kodni sinash',
      verifyPending: 'Tekshiruv kutilmoqda',
      verifyClear: 'Yopish',
      notFoundTitle: 'Kod bazada topilmadi',
      notFoundDesc: 'Bu kod tizimda mavjud emas. Yangi dorini hozir ro‘yxatdan o‘tkazing.',
      registerTitle: 'Yangi dorini ro‘yxatdan o‘tkazish',
      registerBtn: 'Ro‘yxatdan o‘tkazish',
      labelsTitle: 'Chop etiladigan DataMatrix yorliqlar',
      labelsSubtitle: 'Har bir dori uchun haqiqiy DataMatrix tasviri — skanerlash yoki chop etish uchun tayyor.',
      printAll: 'Barchasini chop etish',
      printOne: 'Chop etish',
      downloadPng: 'PNG yuklash',
      noCodeMatch: 'Topilmadi',
      expectedCode: 'Kutilgan kod',
      scannedCode: 'Skanerlangan kod',
    },
    crud: {
      add: 'Qo‘shish',
      edit: 'Tahrirlash',
      delete: 'O‘chirish',
      save: 'Saqlash',
      cancel: 'Bekor qilish',
      confirmDelete: 'Ha, o‘chirish',
      addMedicine: 'Yangi dori qo‘shish',
      editMedicine: 'Dorini tahrirlash',
      addPharmacy: 'Yangi dorixona',
      editPharmacy: 'Dorixonani tahrirlash',
      addVehicle: 'Yangi mashina',
      editVehicle: 'Mashinani tahrirlash',
      fields: {
        code: 'Kod',
        name: 'Nomi',
        form: 'Shakli',
        batch: 'Seriya',
        expiryDate: 'Yaroqlilik muddati',
        storageTemp: 'Harorat rejimi',
        quantity: 'Soni (quti)',
        minStock: 'Minimal zaxira',
        boxWeightKg: 'Quti og‘irligi (kg)',
        boxVolumeL: 'Quti hajmi (L)',
        shelfId: 'Javon',
        ageRestriction: 'Yosh cheklovi',
        pregnancyWarning: 'Homiladorlik ogohlantirishi',
        district: 'Tuman',
        demandKg: 'Yuk talabi (kg)',
        demandVolumeL: 'Hajm talabi (L)',
        requiresCold: 'Sovuq zanjir talab qilinadi (2–8 °C)',
        plate: 'Davlat raqami',
        refrigerated: 'Sovutgichli (2–8 °C)',
        capacityKg: 'Yuk ko‘tarish (kg)',
        capacityVolumeL: 'Hajm sig‘imi (L)',
        fuelType: 'Yoqilg‘i turi',
        fuelPer100Km: 'Sarf / 100 km',
        address: 'Manzil',
        phone: 'Telefon',
        email: 'Email',
        contactPerson: 'Mas’ul shaxs',
        workingHours: 'Ish vaqti',
      },
      actions: 'Amallar',
      autoAssign: 'Avto tanlash',
      savedOk: 'Saqlandi',
      deletedOk: 'O‘chirildi',
    },
    medicines: {
      title: 'Dorilar katalogi',
      subtitle: 'Harorat, shakl, seriya va muddat nazorati.',
      searchPlaceholder: 'Kod, nomi yoki seriya bo‘yicha qidirish…',
      allForms: 'Barcha shakllar',
      allTemps: 'Barcha haroratlar',
      allStatuses: 'Barcha holatlar',
      forms: {
        tablet: 'Tabletka',
        capsule: 'Kapsula',
        ampoule: 'Ampula',
        syrup: 'Sirop',
      },
      temps: {
        cold: 'Sovuq (2–8 °C)',
        ambient: 'Oddiy (15–25 °C)',
      },
      statuses: {
        ok: 'Yaroqli',
        low: 'Kam qolgan',
        nearExpiry: 'Muddati yaqin',
        expired: "Muddati o'tgan",
      },
      cols: {
        code: 'Kod',
        name: 'Nomi',
        form: 'Shakli',
        batch: 'Seriyasi',
        expiry: 'Muddati',
        temp: 'Harorat',
        qty: 'Soni',
        dimensions: "Og'irlik / Hajm",
        shelf: 'Javon',
        status: 'Holat',
      },
      card: {
        details: 'Dori kartochkasi',
        sampleTag: 'Tizim ma’lumoti',
        ageRestriction: 'Yosh cheklovi',
        pregnancyWarning: 'Homiladorlikka oid ogohlantirish',
        weight: 'Quti og‘irligi',
        volume: 'Quti hajmi',
        minStock: 'Minimal zaxira',
        queueInbound: 'Kirim qo‘shish',
        queueOutbound: 'Chiqim buyurtma',
        close: 'Yopish',
        blockedExpired: "Muddati o'tgani sababli chiqim bloklangan",
      },
    },
    orders: {
      title: 'Kirim va chiqim buyurtmalari',
      subtitle: 'Kirimda harorat va shaklga qarab javon tanlanadi; chiqimda FEFO ishlaydi.',
      inboundTab: 'Kirim',
      outboundTab: 'Chiqim (FEFO)',
      allTab: 'Barchasi',
      createInbound: 'Yangi kirim',
      createOutbound: 'Yangi chiqim',
      selectMedicine: 'Dorini tanlang',
      selectPharmacy: 'Dorixonani tanlang',
      quantity: 'Quti soni',
      submitInbound: 'Kirimni yuborish',
      submitOutbound: 'FEFO bo‘yicha buyurtma',
      fefoHint: 'Tizim muddati eng yaqin, lekin o‘tmagan partiyani avtomatik tanlaydi.',
      statuses: {
        queued: 'Navbatda',
        scanning: 'Skanerlanmoqda',
        assigned: 'Robot biriktirildi',
        inProgress: 'Bajarilmoqda',
        completed: 'Yakunlandi',
        blocked: 'Bloklandi',
      },
      cols: {
        id: '№',
        type: 'Turi',
        medicine: 'Dori',
        qty: 'Soni',
        batch: 'Seriya',
        shelf: 'Javon',
        robot: 'Robot',
        status: 'Holat',
        duration: 'Vaqt',
      },
      types: {
        inbound: 'Kirim',
        outbound: 'Chiqim',
      },
      empty: 'Bu filtr bo‘yicha buyurtma topilmadi.',
      blockedReason: "Muddati o'tgan — chiqim bloklandi",
      coldNote: '2–8 °C talab qilinadi',
    },
    transport: {
      title: 'Toshkent yetkazib berish tizimi',
      subtitle: 'Avtopark va dorixonalar bo‘yicha optimallashtirilgan marshrutlar',
      mapTitle: 'Toshkent xaritasi (OpenStreetMap)',
      warehouseLabel: 'Markaziy ombor',
      optimizeBtn: 'Marshrutni hisoblash',
      startTrips: 'Reyslarni boshlash',
      algorithmNote: 'OSRM yo’l masofasi + Nearest Neighbor + 2-opt optimallashtirish',
      fleetTitle: 'Avtopark',
      tripsTitle: 'Reys hisob-kitobi',
      pharmaciesTitle: 'Dorixonalar',
      refrigerated: 'Sovutgichli (2–8 °C)',
      ambient: 'Oddiy furgon',
      fuelTypes: {
        diesel: 'Dizel',
        petrol: 'Benzin',
        cng: 'Metan (CNG)',
      },
      cols: {
        vehicle: 'Mashina',
        stops: 'Bekatlar',
        distance: 'Masofa',
        time: 'Vaqt',
        fuel: "Yoqilg'i",
        cost: 'Xarajat',
        fill: "To'lish %",
        status: 'Holat',
      },
      tripStatuses: {
        planned: 'Rejalashtirilgan',
        enRoute: "Yo'lda",
        delivered: 'Yetkazildi',
      },
      coldBadge: '2–8 °C',
      demand: 'Yuk talabi',
      capacity: "Sig'im",
      consumption: 'Sarf / 100 km',
      noTrips: 'Marshrut tuzish tugmasini bosing.',
      units: {
        km: 'km',
        min: 'daq',
        liters: 'L',
        m3: 'm³',
        uzs: "so'm",
        kg: 'kg',
        vol: 'L',
      },
      modeView: 'Ko‘rish / surish',
      modeAddPharmacy: 'Dorixona qo‘shish',
      modeMoveWarehouse: 'Omborni ko‘chirish',
      clickMapAddHint: 'Yangi dorixona qo‘shish uchun xaritadagi kerakli nuqtaga bosing.',
      clickMapMoveHint: 'Markaziy omborning yangi joyini tanlash uchun xaritaga bosing.',
      dragHint: 'Ombor yoki dorixona belgisini ushlab surish orqali joyini o‘zgartirishingiz mumkin.',
      fitMap: 'Barchasini ko‘rsatish',
      osrmLoading: 'OSRM orqali haqiqiy ko‘cha marshrutlari hisoblanmoqda…',
      osrmError: 'OSRM marshrut serveriga ulanib bo‘lmadi. Taxminiy to‘g‘ri chiziq ko‘rsatilmoqda — qayta urinib ko‘ring.',
      offlineError: 'Internet aloqasi yo‘q. Haqiqiy xarita va OSRM marshrutlari yuklanmadi.',
      tileError: 'OpenStreetMap xarita qatlami yuklanmadi. Internet aloqasini tekshiring.',
      retryBtn: 'Qayta urinish',
      routeSourceOsrm: 'OSRM yo‘li',
      routeSourceFallback: 'Taxminiy',
      editWarehouse: 'Omborni tahrirlash',
      warehouseCoords: 'Ombor koordinatalari',
      coordinates: 'Koordinatalar (lat, lng)',
      moveOnMap: 'Xaritadan joy tanlash',
      stopOrder: 'Bekat',
      roadRoute: 'Haqiqiy ko‘cha bo‘ylab',
    },
    reports: {
      title: 'Tahlil va hisobotlar',
      subtitle: "Qo'lda ishlaydigan ombor va robotli ombor taqqoslanishi",
      kpi: {
        avgPickTime: "O'rtacha yig'ish vaqti",
        totalDistance: 'Umumiy masofa',
        avgFill: "Mashina to'lish foizi",
        fuelCost: "Yoqilg'i xarajati",
        errorsPrevented: 'Oldi olingan xatolar',
      },
      compareTitle: "Qo'lda va avtomatlashtirilgan ombor solishtiruvi",
      compareSubtitle: 'Quyidagi barcha qiymatlar parametrlardan jonli hisoblanadi',
      manualCol: "Qo'lda ombor",
      autoCol: 'Robotli ombor',
      diffCol: 'Farq',
      metrics: {
        pickTime: "1 buyurtma yig'ish vaqti",
        dailyDistance: 'Kunlik marshrut masofasi',
        fuelCost: "Kunlik yoqilg'i xarajati",
        errorCount: '100 buyurtmadagi xatolar',
        laborCost: 'Kunlik mehnat xarajati',
        fillRate: "Transport to'lish foizi",
        ordersPerHour: 'Soatiga buyurtma',
      },
      charts: {
        pickTimeTitle: "Yig'ish vaqti (soniya / buyurtma)",
        costBreakdownTitle: "Kunlik xarajatlar (ming so'm)",
        errorsTitle: 'Xatolar soni (100 buyurtmaga)',
        manualLabel: "Qo'lda",
        autoLabel: 'Robotli',
      },
      assumptionsTitle: 'Hisob-kitob parametrlarini sozlash',
      assumptionsSubtitle: "Narx, tezlik va vaqt parametrlarini o'zgartiring — hisobot darhol yangilanadi.",
      resetDefaults: 'Asliga qaytarish',
      fields: {
        dieselPrice: "Dizel narxi (so'm/L)",
        petrolPrice: "Benzin narxi (so'm/L)",
        cngPrice: "Metan narxi (so'm/m³)",
        robotSpeed: 'Robot tezligi (px/s)',
        truckSpeed: "Mashina tezligi (km/soat)",
        manualPickSec: "Qo'lda yig'ish (soniya)",
        autoPickSec: "Robot yig'ish (soniya)",
        manualErrorPct: "Qo'lda xato ulushi (%)",
        autoErrorPct: 'Avtomatik xato ulushi (%)',
        staffHourly: "Xodim soatlik to'lovi (so'm)",
        nearExpiryDays: 'Muddat ogohlantirishi (kun)',
        lowStock: 'Kam qoldiq chegarasi (quti)',
      },
    },
    log: {
      title: 'Harakatlar jurnali va xodimlar',
      subtitle: 'Har bir skaner, robot harakati, reys va ogohlantirish vaqti bilan',
      all: 'Barchasi',
      exportCsv: 'CSV yuklab olish',
      clearLog: 'Tozalash',
      categories: {
        inbound: 'Kirim',
        outbound: 'Chiqim',
        robot: 'Robot',
        transport: 'Transport',
        alert: 'Ogohlantirish',
        system: 'Tizim',
      },
      empty: 'Jurnalda yozuvlar yo‘q.',
      staffTitle: 'Kuzatuvchi xodimlar (10 nafar)',
      staffSubtitle: 'Odam jarayonni bevosita bajarmaydi, balki sifat va xavfsizlikni nazorat qiladi',
      roles: {
        receiving: 'Qabul nazoratchisi',
        robotOps: 'Robot operatori',
        outbound: 'Chiqim nazoratchisi',
        assistant: 'Yordamchi',
        pharmacist: 'Farmatsevt',
        manager: 'Ombor menejeri',
      },
      roleSummary: '2 qabul · 2 robot nazorati · 2 chiqim · 2 yordamchi · 1 farmatsevt · 1 menejer',
    },
    messages: {
      systemReady: 'Tizim ishga tayyor.',
      simStarted: 'Ish jarayoni boshlandi.',
      simPaused: "Ish jarayoni to'xtatildi.",
      simReset: "Jarayon boshlang'ich holatga qaytarildi.",
      inboundCreated: 'Kirim navbatga qo‘shildi',
      outboundCreated: 'FEFO bo‘yicha chiqim yaratildi',
      outboundBlocked: "BLOKLANDI: muddati o'tgan dori chiqimga qo'yilmadi",
      robotAssignedIn: 'skanerdan qabul qildi → javon',
      robotAssignedOut: 'FEFO partiyani yuklashga olmoqda',
      inboundDone: 'joylashtirildi',
      outboundDone: 'yuklash joyiga yetkazildi',
      robotFault: 'nosozlik yuz berdi',
      robotRepaired: 'ta’mirlandi va bo‘sh holatga qaytdi',
      robotCharging: 'quvvatlash joyiga yo‘naldi',
      lowBattery: 'quvvat past — zaryadga yuborildi',
      routesOptimized: 'Eng qisqa marshrutlar tuzildi (Nearest Neighbor + 2-opt)',
      tripsDispatched: 'Avtomobillar Toshkent bo‘ylab reysga chiqdi',
      tripsCompleted: 'Barcha dorixonalarga yetkazib berish yakunlandi',
      nearExpiryWarn: 'muddati yaqinlashmoqda',
      lowStockWarn: 'zaxirasi kam qoldi',
      verifiedOk: 'Chiqim tekshiruvi tasdiqlandi',
      verifiedFail: 'Chiqim tekshiruvida kod mos kelmadi',
      medicineAdded: 'Yangi dori qo‘shildi',
      medicineUpdated: 'Dori yangilandi',
      medicineDeleted: 'Dori o‘chirildi',
      pharmacyAdded: 'Yangi dorixona qo‘shildi',
      pharmacyUpdated: 'Dorixona yangilandi',
      pharmacyDeleted: 'Dorixona o‘chirildi',
      warehouseMoved: 'Markaziy ombor joylashuvi yangilandi',
      osrmFailed: 'OSRM marshrutini yuklab bo‘lmadi — taxminiy hisob qo‘llanildi',
      vehicleAdded: 'Yangi mashina qo‘shildi',
      vehicleUpdated: 'Mashina yangilandi',
      vehicleDeleted: 'Mashina o‘chirildi',
      supplierAdded: 'Yangi ta’minotchi qo‘shildi',
      supplierUpdated: 'Ta’minotchi ma’lumotlari yangilandi',
      supplierDeleted: 'Ta’minotchi o‘chirildi',
    },
    suppliers: {
      title: 'Ta’minotchilar',
      subtitle: 'Dori yetkazib beruvchi kompaniyalar, kontaktlar va oxirgi yetkazish sanalari',
      searchPlaceholder: 'Kompaniya, mas’ul shaxs, telefon, manzil yoki dori bo‘yicha qidirish…',
      addBtn: 'Ta’minotchi qo‘shish',
      editTitle: 'Ta’minotchini tahrirlash',
      addTitle: 'Yangi ta’minotchi qo‘shish',
      empty: 'Hozircha ta’minotchilar ro‘yxati bo‘sh.',
      noResults: 'Qidiruv bo‘yicha ta’minotchi topilmadi.',
      fictionalNote: 'Boshlang‘ich kontaktlar namuna sifatida kiritilgan — haqiqiylari bilan tahrirlashingiz mumkin.',
      cols: {
        company: 'Kompaniya nomi',
        contact: 'Mas’ul shaxs',
        phone: 'Telefon',
        email: 'Email',
        address: 'Manzil',
        medicines: 'Yetkazib beradigan dorilari',
        lastDelivery: 'Oxirgi yetkazish',
      },
      fields: {
        companyName: 'Kompaniya nomi',
        contactPerson: 'Mas’ul shaxs',
        phone: 'Telefon',
        email: 'Email',
        address: 'Manzil',
        medicinesSupplied: 'Yetkazib beradigan dorilari',
        medicinesHint: 'Har bir dorini vergul bilan ajrating (masalan: Paratsetamol 500 mg, Ibuprofen 400 mg)',
        lastDeliveryDate: 'Oxirgi yetkazish sanasi',
      },
      stats: {
        total: 'Jami ta’minotchilar',
        coldCapable: 'Faol kontaktlar',
        recentDeliveries: 'Shu oyda yetkazgan',
      },
    },
    pharmaciesDir: {
      title: 'Dorixonalar',
      subtitle: 'Manzillar, kontaktlar, ish vaqti, buyurtmalar tarixi va yetkazish holati',
      searchPlaceholder: 'Dorixona nomi, tuman, manzil, mas’ul shaxs yoki telefon bo‘yicha qidirish…',
      addBtn: 'Dorixona qo‘shish',
      empty: 'Hozircha dorixonalar qo‘shilmagan.',
      noResults: 'Qidiruv bo‘yicha dorixona topilmadi.',
      fictionalNote: 'Boshlang‘ich kontaktlar namuna sifatida kiritilgan — tahrirlab haqiqiylarini kiriting.',
      cardTitle: 'Dorixona kartochkasi',
      openCard: 'Kartochka',
      viewOnMap: 'Xaritada ko‘rish',
      deliveryStatus: 'Yetkazish holati',
      deliveryStatuses: {
        planned: 'Rejalashtirilgan',
        enRoute: 'Yo‘lda',
        delivered: 'Yetkazildi',
        unassigned: 'Reys biriktirilmagan',
      },
      assignedVehicle: 'Biriktirilgan mashina',
      stopNumber: 'Bekat tartibi',
      orderHistory: 'Buyurtmalar tarixi',
      noOrders: 'Bu dorixona uchun hali buyurtma tarixi yo‘q.',
      fields: {
        address: 'Manzil',
        phone: 'Telefon',
        email: 'Email',
        contactPerson: 'Mas’ul shaxs',
        workingHours: 'Ish vaqti',
        demand: 'Yuk talabi',
        tempMode: 'Harorat rejimi',
        coordinates: 'Koordinatalar',
      },
      coldRequired: 'Sovuq zanjir (2–8 °C)',
      ambientOnly: 'Oddiy (15–25 °C)',
      ordersCount: 'Buyurtmalar',
      totalBoxes: 'Jami quti',
      showDetails: 'Batafsil',
    },
    assistant: {
      buttonLabel: 'AI yordamchi',
      title: 'AI yordamchi',
      subtitle: 'Dastur, atamalar va ombor ma’lumotlari bo‘yicha sodda tushuntirish',
      placeholder: 'Savolingizni yozing…',
      send: 'Yuborish',
      clear: 'Tozalash',
      close: 'Yopish',
      welcome: 'Salom! Men MedFlow Toshkent yordamchisiman. Dasturdan foydalanish, FEFO yoki marshrut kabi atamalar, shuningdek ombordagi qoldiq, muddat, reys va xarajatlar haqida so‘rashingiz mumkin.',
      safetyNotice: 'Eslatma: davolash va dori dozasi bo‘yicha maslahat berilmaydi — buning uchun farmatsevt yoki shifokorga murojaat qiling.',
      thinking: 'yozyapti...',
      quickPrompts: [
        'FEFO nima va qanday ishlaydi?',
        'Muddati o‘tgan yoki yaqin dorilar qaysilar?',
        'Bugungi reyslar va yoqilg‘i xarajati qancha?',
        'Dasturdan qanday foydalaniladi?',
      ],
      errorMissingKey: 'Serverda Gemini API kaliti sozlanmagan. Iltimos, sozlamalarda kalitni tekshiring.',
      errorRateLimit: 'So‘rovlar limiti tugadi. Birozdan so‘ng qayta urinib ko‘ring.',
      errorApiKey: 'API kalitida xatolik yuz berdi. Sozlamalarni tekshiring.',
      errorGeneric: 'Javob olishda xatolik yuz berdi. Iltimos, qayta urinib ko‘ring.',
      retry: 'Qayta urinish',
    },
  },

  ru: {
    brand: 'MedFlow Ташкент',
    brandSub: 'Автоматизированный склад лекарств',
    simBadge: 'Логистика Ташкента',
    nav: {
      warehouse: 'Карта склада',
      scanner: 'Сканер',
      medicines: 'Препараты',
      orders: 'Заказы',
      transport: 'Транспорт',
      suppliers: 'Поставщики',
      pharmacies: 'Аптеки',
      reports: 'Отчёт',
      log: 'Журнал',
    },
    controls: {
      start: 'Начать работу',
      pause: 'Остановить',
      reset: 'Сбросить',
      speed: 'Скорость',
      simClock: 'Время',
      running: 'Работает',
      paused: 'Пауза',
    },
    warehouse: {
      title: 'Карта склада',
      subtitle: 'Автоматическая сортировка, 4 робота и холодная камера 2–8 °C',
      receiving: 'Зона приёмки',
      conveyor: 'Конвейер',
      scanner: 'Сканер кода',
      ambientZone: 'Обычные стеллажи (15–25 °C)',
      coldRoom: 'Холодная камера',
      coldTemp: '2–8 °C',
      loadingBay: 'Зона отгрузки',
      chargingDock: 'Зарядная станция',
      robotsTitle: 'Статус роботов',
      robotStates: {
        idle: 'Свободен',
        busy: 'Занят',
        charging: 'Заряжается',
        fault: 'Неисправен',
      },
      battery: 'Заряд',
      completed: 'Выполнено',
      carrying: 'Груз',
      yielding: 'Уступает путь',
      triggerFault: 'Сбой',
      repairRobot: 'Починить',
      sendCharge: 'Зарядка',
      quickActions: 'Быстрые действия',
      newInbound: 'Скан приёмки',
      newOutbound: 'Отгрузка (FEFO)',
      dispatchFleet: 'Построить маршруты',
      activeAlerts: 'Активные предупреждения',
      expiredBlocked: 'Просрочено (блокировка)',
      nearExpiryCount: 'Скоро истекает',
      lowStockCount: 'Малый остаток',
      legend: 'Обозначения',
      scanningBox: 'Сканируется',
      noScanActive: 'Конвейер в ожидании',
      view2d: '2D',
      view3d: '3D',
      resetView: 'Исходный вид',
      followRobot: 'Следить за роботом',
      followingRobot: 'Слежение активно',
      stopFollow: 'Остановить слежение',
      hint3d: 'Вращение: тяните · Масштаб: колесо / щипок · Клик: робот или стеллаж',
      shelfInfoTitle: 'Данные стеллажа',
      zoneAmbient: 'Обычная зона (15–25 °C)',
      zoneCold: 'Холодная камера (2–8 °C)',
      storedMedicines: 'Хранимые препараты',
      shelfEmpty: 'Этот стеллаж пока пуст',
      capacity: 'Вместимость',
      totalStock: 'Всего коробок',
      currentTask: 'Текущая задача',
      closePanel: 'Закрыть',
      phaseToPickup: 'Едет за коробкой',
      phasePicking: 'Поднимает коробку',
      phaseToDrop: 'Везёт коробку',
      phaseDropping: 'Разгружает коробку',
      truckPark: 'Автомобили доставки',
    },
    scanner: {
      title: 'Сканер штрих-кодов и DataMatrix',
      subtitle: 'Камера, ручной ввод или USB-сканер для приёмки, отгрузки и проверки',
      scanTab: 'Сканирование',
      labelsTab: 'Этикетки DataMatrix',
      modeInbound: 'Приёмка',
      modeOutbound: 'Отгрузка',
      inboundHint: 'Система сама подберёт стеллаж по температуре и форме и отправит робота.',
      outboundHint: 'Укажите препарат и количество — робот заберёт коробку, затем сверка кода.',
      methodCamera: 'Камера',
      methodManual: 'Вручную / USB-сканер',
      sampleScanBtn: 'Тестовое сканирование',
      cameraStart: 'Включить камеру',
      cameraStop: 'Выключить камеру',
      cameraActive: 'Наведите камеру на код',
      cameraError: 'Нет доступа к камере или устройство не найдено.',
      cameraUnsupported: 'Этот браузер не поддерживает сканирование с камеры.',
      manualPlaceholder: 'Код (UZ-1001), серия или строка DataMatrix…',
      manualSubmit: 'Проверить',
      scanningNow: 'Выполняется лазерное сканирование…',
      readyPrompt: 'Поднесите код к камере или введите его вручную.',
      resultTitle: 'Карточка препарата',
      warningsTitle: 'Предупреждения',
      qtyLabel: 'Коробок',
      pharmacyLabel: 'Аптека',
      confirmInbound: 'Разместить на стеллаж (робот)',
      confirmOutbound: 'Забрать на отгрузку (FEFO)',
      openWarehouse: 'Открыть карту склада',
      inboundDispatched: 'Заказ создан, робот направлен к стеллажу',
      outboundDispatched: 'Робот везёт коробку — проверьте код ниже',
      outboundBlocked: 'Просроченный препарат не допускается к отгрузке',
      verifyTitle: 'Контрольный сканер отгрузки',
      verifyHint: 'Отсканируйте коробку, чтобы сверить её код с заказом.',
      verifyPlaceholder: 'Введите код для сверки или считайте USB-сканером…',
      verifyBtn: 'Сверить',
      verifyMatch: 'Подтверждено: код совпадает',
      verifyMismatch: 'Ошибка: неверный код препарата! Отгрузка остановлена.',
      verifyQuickMatch: 'Сверить верный код',
      verifyQuickMismatch: 'Проверить неверный код',
      verifyPending: 'Ожидает сверки',
      verifyClear: 'Закрыть',
      notFoundTitle: 'Код не найден в базе',
      notFoundDesc: 'Этот код отсутствует. Зарегистрируйте новый препарат.',
      registerTitle: 'Регистрация нового препарата',
      registerBtn: 'Зарегистрировать',
      labelsTitle: 'Печатные этикетки DataMatrix',
      labelsSubtitle: 'Настоящие изображения DataMatrix для каждого препарата — готово к печати и сканированию.',
      printAll: 'Печать всех',
      printOne: 'Печать',
      downloadPng: 'Скачать PNG',
      noCodeMatch: 'Не найдено',
      expectedCode: 'Ожидаемый код',
      scannedCode: 'Считанный код',
    },
    crud: {
      add: 'Добавить',
      edit: 'Изменить',
      delete: 'Удалить',
      save: 'Сохранить',
      cancel: 'Отмена',
      confirmDelete: 'Да, удалить',
      addMedicine: 'Добавить препарат',
      editMedicine: 'Редактировать препарат',
      addPharmacy: 'Добавить аптеку',
      editPharmacy: 'Редактировать аптеку',
      addVehicle: 'Добавить авто',
      editVehicle: 'Редактировать авто',
      fields: {
        code: 'Код',
        name: 'Название',
        form: 'Форма',
        batch: 'Серия',
        expiryDate: 'Срок годности',
        storageTemp: 'Температурный режим',
        quantity: 'Кол-во (коробок)',
        minStock: 'Мин. остаток',
        boxWeightKg: 'Вес коробки (кг)',
        boxVolumeL: 'Объём коробки (л)',
        shelfId: 'Стеллаж',
        ageRestriction: 'Возрастное ограничение',
        pregnancyWarning: 'Предупреждение при беременности',
        district: 'Район',
        demandKg: 'Запрос веса (кг)',
        demandVolumeL: 'Запрос объёма (л)',
        requiresCold: 'Требуется холод (2–8 °C)',
        plate: 'Госномер',
        refrigerated: 'Рефрижератор (2–8 °C)',
        capacityKg: 'Грузоподъёмность (кг)',
        capacityVolumeL: 'Объём кузова (л)',
        fuelType: 'Тип топлива',
        fuelPer100Km: 'Расход / 100 км',
        address: 'Адрес',
        phone: 'Телефон',
        email: 'Email',
        contactPerson: 'Ответственное лицо',
        workingHours: 'Время работы',
      },
      actions: 'Действия',
      autoAssign: 'Автоподбор',
      savedOk: 'Сохранено',
      deletedOk: 'Удалено',
    },
    medicines: {
      title: 'Каталог лекарств',
      subtitle: 'Контроль температуры, формы, серии и срока годности.',
      searchPlaceholder: 'Поиск по коду, названию или серии…',
      allForms: 'Все формы',
      allTemps: 'Все режимы',
      allStatuses: 'Все статусы',
      forms: {
        tablet: 'Таблетки',
        capsule: 'Капсулы',
        ampoule: 'Ампулы',
        syrup: 'Сироп',
      },
      temps: {
        cold: 'Холод (2–8 °C)',
        ambient: 'Обычный (15–25 °C)',
      },
      statuses: {
        ok: 'Годен',
        low: 'Мало',
        nearExpiry: 'Скоро истекает',
        expired: 'Просрочен',
      },
      cols: {
        code: 'Код',
        name: 'Название',
        form: 'Форма',
        batch: 'Серия',
        expiry: 'Срок годности',
        temp: 'Режим',
        qty: 'Кол-во',
        dimensions: 'Вес / Объём',
        shelf: 'Стеллаж',
        status: 'Статус',
      },
      card: {
        details: 'Карточка препарата',
        sampleTag: 'Данные системы',
        ageRestriction: 'Возрастное ограничение',
        pregnancyWarning: 'Предупреждение при беременности',
        weight: 'Вес коробки',
        volume: 'Объём коробки',
        minStock: 'Мин. остаток',
        queueInbound: 'Добавить приёмку',
        queueOutbound: 'Заказать отгрузку',
        close: 'Закрыть',
        blockedExpired: 'Отгрузка заблокирована: истёк срок годности',
      },
    },
    orders: {
      title: 'Приёмка и отгрузка заказов',
      subtitle: 'Приёмка подбирает стеллаж по температуре и форме; отгрузка работает по FEFO.',
      inboundTab: 'Приёмка',
      outboundTab: 'Отгрузка (FEFO)',
      allTab: 'Все',
      createInbound: 'Новая приёмка',
      createOutbound: 'Новая отгрузка',
      selectMedicine: 'Выберите препарат',
      selectPharmacy: 'Выберите аптеку',
      quantity: 'Коробок',
      submitInbound: 'Отправить на приёмку',
      submitOutbound: 'Создать заказ FEFO',
      fefoHint: 'Система автоматически выбирает партию с ближайшим неистёкшим сроком.',
      statuses: {
        queued: 'В очереди',
        scanning: 'Сканирование',
        assigned: 'Назначен робот',
        inProgress: 'Выполняется',
        completed: 'Завершён',
        blocked: 'Заблокирован',
      },
      cols: {
        id: '№',
        type: 'Тип',
        medicine: 'Препарат',
        qty: 'Кол-во',
        batch: 'Серия',
        shelf: 'Стеллаж',
        robot: 'Робот',
        status: 'Статус',
        duration: 'Время',
      },
      types: {
        inbound: 'Приёмка',
        outbound: 'Отгрузка',
      },
      empty: 'По выбранному фильтру заказов нет.',
      blockedReason: 'Истёк срок годности — отгрузка запрещена',
      coldNote: 'Требуется 2–8 °C',
    },
    transport: {
      title: 'Доставка по Ташкенту',
      subtitle: 'Оптимизированные маршруты по автопарку и аптекам',
      mapTitle: 'Карта Ташкента (OpenStreetMap)',
      warehouseLabel: 'Центральный склад',
      optimizeBtn: 'Построить маршруты',
      startTrips: 'Отправить рейсы',
      algorithmNote: 'Дорожная дистанция OSRM + Nearest Neighbor + 2-opt оптимизация',
      fleetTitle: 'Автопарк',
      tripsTitle: 'Расчёт рейсов',
      pharmaciesTitle: 'Аптеки',
      refrigerated: 'Рефрижератор (2–8 °C)',
      ambient: 'Обычный фургон',
      fuelTypes: {
        diesel: 'Дизель',
        petrol: 'Бензин',
        cng: 'Метан (CNG)',
      },
      cols: {
        vehicle: 'Авто',
        stops: 'Точки',
        distance: 'Дистанция',
        time: 'Время',
        fuel: 'Топливо',
        cost: 'Стоимость',
        fill: 'Загрузка %',
        status: 'Статус',
      },
      tripStatuses: {
        planned: 'Запланирован',
        enRoute: 'В пути',
        delivered: 'Доставлено',
      },
      coldBadge: '2–8 °C',
      demand: 'Объём груза',
      capacity: 'Вместимость',
      consumption: 'Расход / 100 км',
      noTrips: 'Нажмите кнопку расчёта маршрутов.',
      units: {
        km: 'км',
        min: 'мин',
        liters: 'л',
        m3: 'м³',
        uzs: 'сум',
        kg: 'кг',
        vol: 'л',
      },
      modeView: 'Просмотр / перетаскивание',
      modeAddPharmacy: 'Добавить аптеку',
      modeMoveWarehouse: 'Перенести склад',
      clickMapAddHint: 'Нажмите на карту в нужном месте, чтобы добавить аптеку.',
      clickMapMoveHint: 'Нажмите на карту, чтобы указать новое место центрального склада.',
      dragHint: 'Перетаскивайте метки склада и аптек прямо по карте.',
      fitMap: 'Показать всё',
      osrmLoading: 'Расчёт реальных маршрутов по улицам через OSRM…',
      osrmError: 'Не удалось связаться с сервером маршрутизации OSRM. Показаны ориентировочные линии — попробуйте снова.',
      offlineError: 'Нет подключения к интернету. Карта и маршруты OSRM недоступны.',
      tileError: 'Не удалось загрузить тайлы OpenStreetMap. Проверьте интернет.',
      retryBtn: 'Повторить',
      routeSourceOsrm: 'Маршрут OSRM',
      routeSourceFallback: 'Приблизит.',
      editWarehouse: 'Изменить склад',
      warehouseCoords: 'Координаты склада',
      coordinates: 'Координаты (lat, lng)',
      moveOnMap: 'Указать на карте',
      stopOrder: 'Точка',
      roadRoute: 'По реальным дорогам',
    },
    reports: {
      title: 'Аналитика и отчёты',
      subtitle: 'Сравнение ручного и роботизированного склада',
      kpi: {
        avgPickTime: 'Среднее время сборки',
        totalDistance: 'Общий пробег',
        avgFill: 'Средняя загрузка авто',
        fuelCost: 'Расход на топливо',
        errorsPrevented: 'Предотвращено ошибок',
      },
      compareTitle: 'Ручной склад vs. Роботизированный',
      compareSubtitle: 'Все показатели пересчитываются в реальном времени по вашим настройкам',
      manualCol: 'Ручной склад',
      autoCol: 'Роботизированный',
      diffCol: 'Эффект',
      metrics: {
        pickTime: 'Сборка 1 заказа',
        dailyDistance: 'Пробег за день',
        fuelCost: 'Топливо за день',
        errorCount: 'Ошибки на 100 заказов',
        laborCost: 'Затраты на персонал/день',
        fillRate: 'Загрузка транспорта',
        ordersPerHour: 'Заказов в час',
      },
      charts: {
        pickTimeTitle: 'Время сборки (сек / заказ)',
        costBreakdownTitle: 'Суточные расходы (тыс. сум)',
        errorsTitle: 'Количество ошибок (на 100 заказов)',
        manualLabel: 'Ручной',
        autoLabel: 'Роботы',
      },
      assumptionsTitle: 'Параметры расчёта',
      assumptionsSubtitle: 'Меняйте цены, скорости и нормы — отчёты обновляются мгновенно.',
      resetDefaults: 'По умолчанию',
      fields: {
        dieselPrice: 'Цена дизеля (сум/л)',
        petrolPrice: 'Цена бензина (сум/л)',
        cngPrice: 'Цена метана (сум/м³)',
        robotSpeed: 'Скорость робота (пикс/с)',
        truckSpeed: 'Скорость авто (км/ч)',
        manualPickSec: 'Ручная сборка (сек)',
        autoPickSec: 'Робо-сборка (сек)',
        manualErrorPct: 'Ошибки вручную (%)',
        autoErrorPct: 'Ошибки авто (%)',
        staffHourly: 'Ставка сотрудника (сум/ч)',
        nearExpiryDays: 'Порог срока (дней)',
        lowStock: 'Порог остатка (коробок)',
      },
    },
    log: {
      title: 'Журнал событий и персонал',
      subtitle: 'Фиксация каждого сканирования, задачи робота, рейса и предупреждения',
      all: 'Все',
      exportCsv: 'Скачать CSV',
      clearLog: 'Очистить',
      categories: {
        inbound: 'Приёмка',
        outbound: 'Отгрузка',
        robot: 'Робот',
        transport: 'Транспорт',
        alert: 'Внимание',
        system: 'Система',
      },
      empty: 'В журнале пока нет записей.',
      staffTitle: 'Наблюдающий персонал (10 чел.)',
      staffSubtitle: 'Сотрудники контролируют качество, холодную цепь и работу роботов',
      roles: {
        receiving: 'Контролёр приёмки',
        robotOps: 'Оператор роботов',
        outbound: 'Контролёр отгрузки',
        assistant: 'Помощник',
        pharmacist: 'Фармацевт',
        manager: 'Менеджер склада',
      },
      roleSummary: '2 приёмка · 2 контроль роботов · 2 отгрузка · 2 помощника · 1 фармацевт · 1 менеджер',
    },
    messages: {
      systemReady: 'Система готова к работе.',
      simStarted: 'Работа запущена.',
      simPaused: 'Работа приостановлена.',
      simReset: 'Процесс сброшен к начальному состоянию.',
      inboundCreated: 'Приёмка добавлена в очередь',
      outboundCreated: 'Создан заказ FEFO',
      outboundBlocked: 'ЗАБЛОКИРОВАНО: просроченный препарат не допущен к отгрузке',
      robotAssignedIn: 'получил коробку со сканера → стеллаж',
      robotAssignedOut: 'забирает FEFO партию на отгрузку',
      inboundDone: 'размещён',
      outboundDone: 'доставлен в зону отгрузки',
      robotFault: 'зафиксирован сбой',
      robotRepaired: 'отремонтирован и свободен',
      robotCharging: 'направился на зарядку',
      lowBattery: 'низкий заряд — отправлен на станцию',
      routesOptimized: 'Оптимальные маршруты построены (Nearest Neighbor + 2-opt)',
      tripsDispatched: 'Машины выехали по маршрутам Ташкента',
      tripsCompleted: 'Доставка во все аптеки завершена',
      nearExpiryWarn: 'срок скоро истекает',
      lowStockWarn: 'малый остаток',
      verifiedOk: 'Контрольная сверка отгрузки пройдена',
      verifiedFail: 'Несовпадение кода при сверке отгрузки',
      medicineAdded: 'Добавлен новый препарат',
      medicineUpdated: 'Препарат обновлён',
      medicineDeleted: 'Препарат удалён',
      pharmacyAdded: 'Добавлена новая аптека',
      pharmacyUpdated: 'Аптека обновлена',
      pharmacyDeleted: 'Аптека удалена',
      warehouseMoved: 'Расположение центрального склада обновлено',
      osrmFailed: 'Не удалось получить маршрут OSRM — использован приближённый расчёт',
      vehicleAdded: 'Добавлен новый автомобиль',
      vehicleUpdated: 'Автомобиль обновлён',
      vehicleDeleted: 'Автомобиль удалён',
      supplierAdded: 'Добавлен новый поставщик',
      supplierUpdated: 'Данные поставщика обновлены',
      supplierDeleted: 'Поставщик удалён',
    },
    suppliers: {
      title: 'Поставщики',
      subtitle: 'Компании-поставщики лекарств, контакты и даты последних поставок',
      searchPlaceholder: 'Поиск по компании, контакту, телефону, адресу или препарату…',
      addBtn: 'Добавить поставщика',
      editTitle: 'Редактировать поставщика',
      addTitle: 'Новый поставщик',
      empty: 'Список поставщиков пока пуст.',
      noResults: 'По вашему запросу поставщики не найдены.',
      fictionalNote: 'Начальные контакты вымышленные — вы можете заменить их на реальные.',
      cols: {
        company: 'Компания',
        contact: 'Ответственное лицо',
        phone: 'Телефон',
        email: 'Email',
        address: 'Адрес',
        medicines: 'Поставляемые препараты',
        lastDelivery: 'Последняя поставка',
      },
      fields: {
        companyName: 'Название компании',
        contactPerson: 'Ответственное лицо',
        phone: 'Телефон',
        email: 'Email',
        address: 'Адрес',
        medicinesSupplied: 'Поставляемые препараты',
        medicinesHint: 'Укажите препараты через запятую (например: Парацетамол 500 мг, Ибупрофен 400 мг)',
        lastDeliveryDate: 'Дата последней поставки',
      },
      stats: {
        total: 'Всего поставщиков',
        coldCapable: 'Активных контактов',
        recentDeliveries: 'Поставки в этом месяце',
      },
    },
    pharmaciesDir: {
      title: 'Аптеки',
      subtitle: 'Адреса, контакты, режим работы, история заказов и статус доставки',
      searchPlaceholder: 'Поиск по названию, району, адресу, контакту или телефону…',
      addBtn: 'Добавить аптеку',
      empty: 'Аптеки пока не добавлены.',
      noResults: 'По вашему запросу аптеки не найдены.',
      fictionalNote: 'Начальные контакты вымышленные — замените их на реальные при редактировании.',
      cardTitle: 'Карточка аптеки',
      openCard: 'Карточка',
      viewOnMap: 'Показать на карте',
      deliveryStatus: 'Статус доставки',
      deliveryStatuses: {
        planned: 'Запланировано',
        enRoute: 'В пути',
        delivered: 'Доставлено',
        unassigned: 'Рейс не назначен',
      },
      assignedVehicle: 'Назначенный транспорт',
      stopNumber: 'Порядок остановки',
      orderHistory: 'История заказов',
      noOrders: 'Для этой аптеки пока нет истории заказов.',
      fields: {
        address: 'Адрес',
        phone: 'Телефон',
        email: 'Email',
        contactPerson: 'Ответственное лицо',
        workingHours: 'Время работы',
        demand: 'Объём заказа',
        tempMode: 'Температурный режим',
        coordinates: 'Координаты',
      },
      coldRequired: 'Холодовая цепь (2–8 °C)',
      ambientOnly: 'Обычный (15–25 °C)',
      ordersCount: 'Заказов',
      totalBoxes: 'Всего коробок',
      showDetails: 'Подробнее',
    },
    assistant: {
      buttonLabel: 'AI помощник',
      title: 'AI помощник',
      subtitle: 'Простые объяснения по программе, терминам и данным склада',
      placeholder: 'Задайте вопрос…',
      send: 'Отправить',
      clear: 'Очистить',
      close: 'Закрыть',
      welcome: 'Здравствуйте! Я помощник MedFlow Ташкент. Помогу разобраться с программой, терминами (FEFO, маршрут), а также с остатками, сроками годности, рейсами и расходами склада.',
      safetyNotice: 'Важно: советы по лечению и дозировке лекарств не даются — обратитесь к фармацевту или врачу.',
      thinking: 'печатает...',
      quickPrompts: [
        'Что такое FEFO и как это работает?',
        'Какие препараты просрочены или скоро истекают?',
        'Сколько стоят сегодняшние рейсы и топливо?',
        'Как пользоваться программой?',
      ],
      errorMissingKey: 'На сервере не настроен ключ Gemini API. Проверьте настройки.',
      errorRateLimit: 'Превышен лимит запросов. Попробуйте чуть позже.',
      errorApiKey: 'Ошибка API ключа. Проверьте настройки.',
      errorGeneric: 'Не удалось получить ответ. Попробуйте снова.',
      retry: 'Повторить',
    },
  },

  en: {
    brand: 'MedFlow Tashkent',
    brandSub: 'Automated pharma warehouse',
    simBadge: 'Tashkent logistics system',
    nav: {
      warehouse: 'Warehouse',
      scanner: 'Scanner',
      medicines: 'Medicines',
      orders: 'Orders',
      transport: 'Transport',
      suppliers: 'Suppliers',
      pharmacies: 'Pharmacies',
      reports: 'Reports',
      log: 'Log',
    },
    controls: {
      start: 'Start work',
      pause: 'Pause',
      reset: 'Reset',
      speed: 'Speed',
      simClock: 'Clock',
      running: 'Running',
      paused: 'Paused',
    },
    warehouse: {
      title: 'Warehouse map',
      subtitle: 'Automated sorting, 4 robots, and 2–8 °C cold storage chamber',
      receiving: 'Receiving bay',
      conveyor: 'Conveyor',
      scanner: 'Code scanner',
      ambientZone: 'Ambient racks (15–25 °C)',
      coldRoom: 'Cold room',
      coldTemp: '2–8 °C',
      loadingBay: 'Loading bay',
      chargingDock: 'Charging dock',
      robotsTitle: 'Robot fleet',
      robotStates: {
        idle: 'Idle',
        busy: 'Busy',
        charging: 'Charging',
        fault: 'Fault',
      },
      battery: 'Battery',
      completed: 'Done',
      carrying: 'Load',
      yielding: 'Yielding lane',
      triggerFault: 'Report fault',
      repairRobot: 'Repair',
      sendCharge: 'Charge',
      quickActions: 'Quick actions',
      newInbound: 'Scan inbound',
      newOutbound: 'Order (FEFO)',
      dispatchFleet: 'Optimize routes',
      activeAlerts: 'Active alerts',
      expiredBlocked: 'Expired (blocked)',
      nearExpiryCount: 'Near expiry',
      lowStockCount: 'Low stock',
      legend: 'Legend',
      scanningBox: 'Scanning',
      noScanActive: 'Conveyor standby',
      view2d: '2D',
      view3d: '3D',
      resetView: 'Reset view',
      followRobot: 'Follow robot',
      followingRobot: 'Following',
      stopFollow: 'Stop following',
      hint3d: 'Orbit: drag · Zoom: scroll / pinch · Tap: robot or shelf',
      shelfInfoTitle: 'Shelf details',
      zoneAmbient: 'Ambient zone (15–25 °C)',
      zoneCold: 'Cold room (2–8 °C)',
      storedMedicines: 'Stored medicines',
      shelfEmpty: 'This shelf is currently empty',
      capacity: 'Capacity',
      totalStock: 'Total boxes',
      currentTask: 'Current task',
      closePanel: 'Close',
      phaseToPickup: 'Heading to pickup',
      phasePicking: 'Lifting box',
      phaseToDrop: 'Carrying box',
      phaseDropping: 'Placing box',
      truckPark: 'Delivery fleet',
    },
    scanner: {
      title: 'Barcode & DataMatrix scanner',
      subtitle: 'Camera, manual/USB scanner for inbound, outbound, and verification',
      scanTab: 'Scan',
      labelsTab: 'DataMatrix labels',
      modeInbound: 'Inbound',
      modeOutbound: 'Outbound',
      inboundHint: 'System selects the optimal shelf by temperature and form and dispatches a robot.',
      outboundHint: 'Choose medicine and quantity — robot fetches the box for code verification.',
      methodCamera: 'Camera',
      methodManual: 'Manual / USB scanner',
      sampleScanBtn: 'Quick scan',
      cameraStart: 'Start camera',
      cameraStop: 'Stop camera',
      cameraActive: 'Point camera at code',
      cameraError: 'Camera permission denied or device unavailable.',
      cameraUnsupported: 'Camera scanning is not supported in this browser.',
      manualPlaceholder: 'Code (UZ-1001), batch, or DataMatrix text…',
      manualSubmit: 'Check code',
      scanningNow: 'Laser scan in progress…',
      readyPrompt: 'Hold a label to the camera or enter a code.',
      resultTitle: 'Medicine card',
      warningsTitle: 'Warnings',
      qtyLabel: 'Boxes',
      pharmacyLabel: 'Pharmacy',
      confirmInbound: 'Store on shelf (robot)',
      confirmOutbound: 'Fetch for outbound (FEFO)',
      openWarehouse: 'Open warehouse map',
      inboundDispatched: 'Inbound queued and robot dispatched to shelf',
      outboundDispatched: 'Robot is fetching the box — verify code below',
      outboundBlocked: 'Expired medicine cannot be dispatched',
      verifyTitle: 'Outbound verification scanner',
      verifyHint: 'Scan the picked box code to match it against the outbound order.',
      verifyPlaceholder: 'Enter or USB-scan code to verify…',
      verifyBtn: 'Compare',
      verifyMatch: 'Verified: code matches order',
      verifyMismatch: 'Mismatch: wrong medicine code! Dispatch halted.',
      verifyQuickMatch: 'Verify matching code',
      verifyQuickMismatch: 'Test mismatch code',
      verifyPending: 'Pending verification',
      verifyClear: 'Dismiss',
      notFoundTitle: 'Code not found',
      notFoundDesc: 'This code is not in the catalog yet. Register the new medicine now.',
      registerTitle: 'Register new medicine',
      registerBtn: 'Register medicine',
      labelsTitle: 'Printable DataMatrix labels',
      labelsSubtitle: 'Scannable DataMatrix labels for every medicine — ready to print or download.',
      printAll: 'Print all',
      printOne: 'Print',
      downloadPng: 'Download PNG',
      noCodeMatch: 'No match',
      expectedCode: 'Expected code',
      scannedCode: 'Scanned code',
    },
    crud: {
      add: 'Add',
      edit: 'Edit',
      delete: 'Delete',
      save: 'Save',
      cancel: 'Cancel',
      confirmDelete: 'Confirm delete',
      addMedicine: 'Add medicine',
      editMedicine: 'Edit medicine',
      addPharmacy: 'Add pharmacy',
      editPharmacy: 'Edit pharmacy',
      addVehicle: 'Add vehicle',
      editVehicle: 'Edit vehicle',
      fields: {
        code: 'Code',
        name: 'Name',
        form: 'Form',
        batch: 'Batch',
        expiryDate: 'Expiry date',
        storageTemp: 'Storage temp',
        quantity: 'Quantity (boxes)',
        minStock: 'Min stock',
        boxWeightKg: 'Box weight (kg)',
        boxVolumeL: 'Box volume (L)',
        shelfId: 'Shelf',
        ageRestriction: 'Age restriction',
        pregnancyWarning: 'Pregnancy warning',
        district: 'District',
        demandKg: 'Demand (kg)',
        demandVolumeL: 'Volume (L)',
        requiresCold: 'Cold-chain required (2–8 °C)',
        plate: 'License plate',
        refrigerated: 'Refrigerated (2–8 °C)',
        capacityKg: 'Capacity (kg)',
        capacityVolumeL: 'Volume capacity (L)',
        fuelType: 'Fuel type',
        fuelPer100Km: 'Use / 100 km',
        address: 'Address',
        phone: 'Phone',
        email: 'Email',
        contactPerson: 'Contact person',
        workingHours: 'Working hours',
      },
      actions: 'Actions',
      autoAssign: 'Auto assign',
      savedOk: 'Saved',
      deletedOk: 'Deleted',
    },
    medicines: {
      title: 'Medicine catalog',
      subtitle: 'Temperature, form, batch, and expiry control.',
      searchPlaceholder: 'Search by code, name, or batch…',
      allForms: 'All forms',
      allTemps: 'All temperatures',
      allStatuses: 'All statuses',
      forms: {
        tablet: 'Tablet',
        capsule: 'Capsule',
        ampoule: 'Ampoule',
        syrup: 'Syrup',
      },
      temps: {
        cold: 'Cold (2–8 °C)',
        ambient: 'Ambient (15–25 °C)',
      },
      statuses: {
        ok: 'Valid',
        low: 'Low stock',
        nearExpiry: 'Near expiry',
        expired: 'Expired',
      },
      cols: {
        code: 'Code',
        name: 'Name',
        form: 'Form',
        batch: 'Batch',
        expiry: 'Expiry',
        temp: 'Temp',
        qty: 'Qty',
        dimensions: 'Weight / Vol',
        shelf: 'Shelf',
        status: 'Status',
      },
      card: {
        details: 'Medicine card',
        sampleTag: 'Catalog record',
        ageRestriction: 'Age restriction',
        pregnancyWarning: 'Pregnancy warning',
        weight: 'Box weight',
        volume: 'Box volume',
        minStock: 'Min stock',
        queueInbound: 'Queue inbound',
        queueOutbound: 'Queue outbound',
        close: 'Close',
        blockedExpired: 'Outbound blocked because batch is expired',
      },
    },
    orders: {
      title: 'Inbound & outbound orders',
      subtitle: 'Inbound selects shelf by temp & form; outbound enforces FEFO.',
      inboundTab: 'Inbound',
      outboundTab: 'Outbound (FEFO)',
      allTab: 'All',
      createInbound: 'New inbound',
      createOutbound: 'New outbound',
      selectMedicine: 'Select medicine',
      selectPharmacy: 'Select pharmacy',
      quantity: 'Boxes',
      submitInbound: 'Queue inbound',
      submitOutbound: 'Create FEFO order',
      fefoHint: 'Automatically picks the earliest non-expired batch.',
      statuses: {
        queued: 'Queued',
        scanning: 'Scanning',
        assigned: 'Robot assigned',
        inProgress: 'In progress',
        completed: 'Completed',
        blocked: 'Blocked',
      },
      cols: {
        id: 'ID',
        type: 'Type',
        medicine: 'Medicine',
        qty: 'Qty',
        batch: 'Batch',
        shelf: 'Shelf',
        robot: 'Robot',
        status: 'Status',
        duration: 'Time',
      },
      types: {
        inbound: 'Inbound',
        outbound: 'Outbound',
      },
      empty: 'No orders match this filter.',
      blockedReason: 'Expired batch — outbound blocked',
      coldNote: 'Requires 2–8 °C',
    },
    transport: {
      title: 'Tashkent delivery routing',
      subtitle: 'Optimized routes across fleet and pharmacies',
      mapTitle: 'Tashkent map (OpenStreetMap)',
      warehouseLabel: 'Central warehouse',
      optimizeBtn: 'Optimize routes',
      startTrips: 'Dispatch fleet',
      algorithmNote: 'OSRM road distances + Nearest Neighbor + 2-opt optimization',
      fleetTitle: 'Vehicle fleet',
      tripsTitle: 'Trip breakdown',
      pharmaciesTitle: 'Pharmacies',
      refrigerated: 'Refrigerated (2–8 °C)',
      ambient: 'Ambient van',
      fuelTypes: {
        diesel: 'Diesel',
        petrol: 'Petrol',
        cng: 'CNG',
      },
      cols: {
        vehicle: 'Vehicle',
        stops: 'Stops',
        distance: 'Distance',
        time: 'Time',
        fuel: 'Fuel',
        cost: 'Cost',
        fill: 'Fill %',
        status: 'Status',
      },
      tripStatuses: {
        planned: 'Planned',
        enRoute: 'En route',
        delivered: 'Delivered',
      },
      coldBadge: '2–8 °C',
      demand: 'Demand',
      capacity: 'Capacity',
      consumption: 'Use / 100 km',
      noTrips: 'Click optimize routes to build trips.',
      units: {
        km: 'km',
        min: 'min',
        liters: 'L',
        m3: 'm³',
        uzs: 'UZS',
        kg: 'kg',
        vol: 'L',
      },
      modeView: 'Browse / drag',
      modeAddPharmacy: 'Add pharmacy',
      modeMoveWarehouse: 'Move warehouse',
      clickMapAddHint: 'Click anywhere on the map to place a new pharmacy.',
      clickMapMoveHint: 'Click anywhere on the map to relocate the central warehouse.',
      dragHint: 'Drag warehouse or pharmacy pins directly on the map to relocate them.',
      fitMap: 'Fit routes',
      osrmLoading: 'Calculating real street routes via OSRM…',
      osrmError: 'Could not reach OSRM routing server. Showing approximate lines — please retry.',
      offlineError: 'You appear to be offline. Live map tiles and OSRM routes are unavailable.',
      tileError: 'OpenStreetMap tiles failed to load. Check your internet connection.',
      retryBtn: 'Retry',
      routeSourceOsrm: 'OSRM road',
      routeSourceFallback: 'Estimate',
      editWarehouse: 'Edit warehouse',
      warehouseCoords: 'Warehouse coordinates',
      coordinates: 'Coordinates (lat, lng)',
      moveOnMap: 'Pick on map',
      stopOrder: 'Stop',
      roadRoute: 'Real street route',
    },
    reports: {
      title: 'Analytics & reports',
      subtitle: 'Manual warehouse vs. automated robotic warehouse comparison',
      kpi: {
        avgPickTime: 'Avg pick time',
        totalDistance: 'Total distance',
        avgFill: 'Avg vehicle fill',
        fuelCost: 'Fuel cost',
        errorsPrevented: 'Errors avoided',
      },
      compareTitle: 'Manual vs. Automated comparison',
      compareSubtitle: 'All figures update live from the editable parameters below',
      manualCol: 'Manual',
      autoCol: 'Automated',
      diffCol: 'Change',
      metrics: {
        pickTime: 'Order pick time',
        dailyDistance: 'Daily distance',
        fuelCost: 'Daily fuel cost',
        errorCount: 'Errors per 100 orders',
        laborCost: 'Daily labor cost',
        fillRate: 'Vehicle fill rate',
        ordersPerHour: 'Orders per hour',
      },
      charts: {
        pickTimeTitle: 'Pick time (sec / order)',
        costBreakdownTitle: 'Daily cost (thousand UZS)',
        errorsTitle: 'Errors (per 100 orders)',
        manualLabel: 'Manual',
        autoLabel: 'Robotic',
      },
      assumptionsTitle: 'Editable parameters',
      assumptionsSubtitle: 'Adjust prices, speeds, and pick times to recalculate every report.',
      resetDefaults: 'Reset defaults',
      fields: {
        dieselPrice: 'Diesel price (UZS/L)',
        petrolPrice: 'Petrol price (UZS/L)',
        cngPrice: 'CNG price (UZS/m³)',
        robotSpeed: 'Robot speed (px/s)',
        truckSpeed: 'Truck speed (km/h)',
        manualPickSec: 'Manual pick (sec)',
        autoPickSec: 'Auto pick (sec)',
        manualErrorPct: 'Manual error rate (%)',
        autoErrorPct: 'Auto error rate (%)',
        staffHourly: 'Hourly wage (UZS)',
        nearExpiryDays: 'Expiry warning (days)',
        lowStock: 'Low stock threshold',
      },
    },
    log: {
      title: 'Activity log & staff',
      subtitle: 'Timestamped record of scans, robots, routes, and alerts',
      all: 'All',
      exportCsv: 'Export CSV',
      clearLog: 'Clear',
      categories: {
        inbound: 'Inbound',
        outbound: 'Outbound',
        robot: 'Robot',
        transport: 'Transport',
        alert: 'Alert',
        system: 'System',
      },
      empty: 'No log entries recorded yet.',
      staffTitle: 'Observer staff roster (10)',
      staffSubtitle: 'Staff monitor quality, cold-chain compliance, and robot uptime',
      roles: {
        receiving: 'Receiving observer',
        robotOps: 'Robot operator',
        outbound: 'Outbound observer',
        assistant: 'Assistant',
        pharmacist: 'Pharmacist',
        manager: 'Warehouse manager',
      },
      roleSummary: '2 receiving · 2 robot ops · 2 outbound · 2 assistants · 1 pharmacist · 1 manager',
    },
    messages: {
      systemReady: 'System ready for operations.',
      simStarted: 'Operations started.',
      simPaused: 'Operations paused.',
      simReset: 'Process reset to initial state.',
      inboundCreated: 'Inbound queued',
      outboundCreated: 'FEFO outbound order created',
      outboundBlocked: 'BLOCKED: expired batch cannot be dispatched',
      robotAssignedIn: 'picked box from scanner → shelf',
      robotAssignedOut: 'fetching FEFO batch to loading bay',
      inboundDone: 'stored on',
      outboundDone: 'delivered to loading bay',
      robotFault: 'reported fault',
      robotRepaired: 'repaired and back to idle',
      robotCharging: 'heading to charging dock',
      lowBattery: 'low battery — sent to charge',
      routesOptimized: 'Shortest routes computed (Nearest Neighbor + 2-opt)',
      tripsDispatched: 'Fleet dispatched across Tashkent',
      tripsCompleted: 'All pharmacy deliveries completed',
      nearExpiryWarn: 'approaching expiry',
      lowStockWarn: 'running low on stock',
      verifiedOk: 'Outbound scan verified',
      verifiedFail: 'Outbound verification mismatch',
      medicineAdded: 'New medicine added',
      medicineUpdated: 'Medicine updated',
      medicineDeleted: 'Medicine deleted',
      pharmacyAdded: 'New pharmacy added',
      pharmacyUpdated: 'Pharmacy updated',
      pharmacyDeleted: 'Pharmacy deleted',
      warehouseMoved: 'Central warehouse location updated',
      osrmFailed: 'OSRM route request failed — using estimated distances',
      vehicleAdded: 'New vehicle added',
      vehicleUpdated: 'Vehicle updated',
      vehicleDeleted: 'Vehicle deleted',
      supplierAdded: 'New supplier added',
      supplierUpdated: 'Supplier updated',
      supplierDeleted: 'Supplier deleted',
    },
    suppliers: {
      title: 'Suppliers',
      subtitle: 'Pharmaceutical supplier companies, contacts, and latest delivery dates',
      searchPlaceholder: 'Search by company, contact, phone, address, or medicine…',
      addBtn: 'Add supplier',
      editTitle: 'Edit supplier',
      addTitle: 'Add supplier',
      empty: 'No suppliers added yet.',
      noResults: 'No suppliers match your search.',
      fictionalNote: 'Initial contacts are fictional placeholders — edit them to enter your real details.',
      cols: {
        company: 'Company name',
        contact: 'Contact person',
        phone: 'Phone',
        email: 'Email',
        address: 'Address',
        medicines: 'Supplied medicines',
        lastDelivery: 'Last delivery',
      },
      fields: {
        companyName: 'Company name',
        contactPerson: 'Contact person',
        phone: 'Phone',
        email: 'Email',
        address: 'Address',
        medicinesSupplied: 'Supplied medicines',
        medicinesHint: 'Separate medicines with commas (e.g., Paracetamol 500 mg, Ibuprofen 400 mg)',
        lastDeliveryDate: 'Last delivery date',
      },
      stats: {
        total: 'Total suppliers',
        coldCapable: 'Active contacts',
        recentDeliveries: 'Delivered this month',
      },
    },
    pharmaciesDir: {
      title: 'Pharmacies',
      subtitle: 'Addresses, contacts, working hours, order history, and delivery status',
      searchPlaceholder: 'Search by name, district, address, contact, or phone…',
      addBtn: 'Add pharmacy',
      empty: 'No pharmacies added yet.',
      noResults: 'No pharmacies match your search.',
      fictionalNote: 'Initial contacts are fictional placeholders — edit them to add your real contacts.',
      cardTitle: 'Pharmacy card',
      openCard: 'Open card',
      viewOnMap: 'View on map',
      deliveryStatus: 'Delivery status',
      deliveryStatuses: {
        planned: 'Planned',
        enRoute: 'En route',
        delivered: 'Delivered',
        unassigned: 'Not assigned',
      },
      assignedVehicle: 'Assigned vehicle',
      stopNumber: 'Stop order',
      orderHistory: 'Order history',
      noOrders: 'No orders recorded for this pharmacy yet.',
      fields: {
        address: 'Address',
        phone: 'Phone',
        email: 'Email',
        contactPerson: 'Contact person',
        workingHours: 'Working hours',
        demand: 'Demand',
        tempMode: 'Temperature mode',
        coordinates: 'Coordinates',
      },
      coldRequired: 'Cold chain (2–8 °C)',
      ambientOnly: 'Ambient (15–25 °C)',
      ordersCount: 'Orders',
      totalBoxes: 'Total boxes',
      showDetails: 'Details',
    },
    assistant: {
      buttonLabel: 'AI assistant',
      title: 'AI assistant',
      subtitle: 'Plain explanations of the app, logistics terms, and live warehouse data',
      placeholder: 'Ask a question…',
      send: 'Send',
      clear: 'Clear',
      close: 'Close',
      welcome: 'Hello! I am the MedFlow Tashkent assistant. Ask me how to use the app, what terms like FEFO or route optimization mean, or about current stock, expiry dates, trips, and fuel costs.',
      safetyNotice: 'Note: I do not give medical treatment or dosage advice — please consult a pharmacist or physician.',
      thinking: 'typing...',
      quickPrompts: [
        'What is FEFO and how does it work?',
        'Which medicines are expired or near expiry?',
        'What is the distance and fuel cost of current trips?',
        'How do I use each section of the app?',
      ],
      errorMissingKey: 'Gemini API key is not configured on the server.',
      errorRateLimit: 'Rate limit reached. Please try again shortly.',
      errorApiKey: 'API key error. Please check your configuration.',
      errorGeneric: 'Could not get a response. Please try again.',
      retry: 'Retry',
    },
  },
};
