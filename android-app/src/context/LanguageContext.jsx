import { createContext, useContext, useEffect, useState } from 'react';

const LanguageContext = createContext(null);

const SPEECH_LOCALE = {
  en: 'en-IN',
  te: 'te-IN',
  hi: 'hi-IN',
};

export function speakText(text, lang = 'en') {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text) {
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(String(text));
    utterance.lang = SPEECH_LOCALE[lang] || 'en-IN';
    utterance.rate = 0.92;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices() || [];
    const targetPrefix = (SPEECH_LOCALE[lang] || 'en-IN').split('-')[0].toLowerCase();
    const matchingVoice =
      voices.find((v) => v.lang?.toLowerCase() === (SPEECH_LOCALE[lang] || '').toLowerCase()) ||
      voices.find((v) => v.lang?.toLowerCase().startsWith(targetPrefix));
    if (matchingVoice) {
      utterance.voice = matchingVoice;
    }

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export function stopSpeaking() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore speech cleanup failure
    }
  }
}

const DICT = {
  en: {
    appName: 'Nissi Aluminium Works',
    shopPortal: 'Shop Sales App',
    adminPortal: 'Owner Web Console',
    listen: 'Listen',
    stop: 'Stop',
    searchPlaceholder: 'Search name, phone, bill...',

    // Nav & Bottom Bar
    navDashboard: 'Home',
    navCustomers: 'Customers',
    navQuotations: 'Estimates',
    navInvoices: 'Bills',
    navPayments: 'Cash Paid',
    navOutstanding: 'Pending Money',
    navWhatsapp: 'WhatsApp',
    navFeedback: 'Ratings',
    navReports: 'Reports',
    navSettings: 'Settings',
    navMore: 'More',
    logout: 'Logout',

    // Login
    shopLoginTitle: 'Shop Login',
    shopLoginSub: 'Enter your phone number & password',
    adminLoginTitle: 'Main Owner Login',
    adminLoginSub: 'Super Admin Web Console',
    phoneLabel: 'Phone Number',
    emailOrPhoneLabel: 'Email or Phone Number',
    passwordLabel: 'Password',
    forgotPassword: 'Forgot Password?',
    signIn: 'Sign In (Open App)',
    signingIn: 'Opening...',
    loginVoiceHelp: 'Enter your 10 digit mobile number and password, then tap the blue Sign In button.',
    adminLoginVoiceHelp: 'Enter admin email or mobile number and password, then tap the blue Sign In button.',

    // Dashboard
    dashTitle: 'Home & Daily Summary',
    dashSub: 'Tap any colorful box below to start work easily.',
    actionAddCustomer: 'Add Customer',
    actionAddCustomerSub: 'Save new client phone',
    actionNewQuote: 'New Estimate',
    actionNewQuoteSub: 'Calculate SFT & price',
    actionPendingMoney: 'Pending Money',
    actionPendingMoneySub: 'Collect balance due',
    actionRecordPay: 'Cash Received',
    actionRecordPaySub: 'Receipts & history',
    today: 'Today',
    thisWeek: 'This Week',
    thisMonth: 'This Month',
    allTime: 'All Time',
    custom: 'Custom',

    // Cards
    totalCustomers: 'Total Customers',
    totalQuotes: 'Total Estimates',
    acceptedQuotes: 'Agreed Quotes',
    rejectedQuotes: 'Rejected Quotes',
    pendingQuotes: 'Waiting Quotes',
    totalInvoices: 'Total Bills',
    fullyPaid: 'Fully Paid',
    totalSales: 'Total Sales',
    receivedMoney: 'Money Received',
    advancePaid: 'Advance Paid',
    pendingMoney: 'Money Due',
    recentQuotes: 'Recent Estimates',
    viewAll: 'See All',

    // Customers
    customersTitle: 'Customers',
    customersSub: 'Tap green Call or WhatsApp button to contact directly.',
    addCustomerBtn: '+ New Customer',
    callBtn: 'Call',
    waBtn: 'WhatsApp',
    historyBtn: 'History',
    quoteBtn: 'New Quote',
    editBtn: 'Edit',

    // Status badges
    statusDRAFT: 'Draft',
    statusSENT: 'Sent',
    statusACCEPTED: 'Agreed',
    statusREJECTED: 'Rejected',
    statusEXPIRED: 'Expired',
    statusACTIVE: 'Active',
    statusINACTIVE: 'Off',
    statusUNPAID: 'Unpaid',
    statusPARTIALLY_PAID: 'Half Paid',
    statusFULLY_PAID: 'Paid Full',

    // Steps & Actions
    stepMade: '1. Made',
    stepSent: '2. Sent WA',
    stepAgreed: '3. Agreed',
    stepBilled: '4. Bill Made',
    stepPaid: '4. Paid Full',
    sendWhatsApp: 'Send on WhatsApp',
    previewPdf: 'View Bill',
    downloadPdf: 'Share / Save PDF',
    markAccepted: 'Customer Agreed',
    reject: 'Rejected',
    makeBill: 'Make Final Bill',
    viewBill: 'Open Bill',
    addPayment: 'Take Payment',
    markWorkDone: 'Work Finished',
    sendFeedback: 'Ask Star Rating',
    readAmount: 'Hear Amount',
    nextStepLabel: 'Next Step:',
  },
  te: {
    appName: 'నిస్సీ అల్యూమినియం వర్క్స్',
    shopPortal: 'షాప్ సేల్స్ యాప్',
    adminPortal: 'ఓనర్ వెబ్ పోర్టల్',
    listen: 'వినండి',
    stop: 'ఆపండి',
    searchPlaceholder: 'పేరు, ఫోన్ నంబర్, బిల్లు వెతకండి...',

    navDashboard: 'హోమ్',
    navCustomers: 'కస్టమర్లు',
    navQuotations: 'అంచనా బిల్లు',
    navInvoices: 'బిల్లులు',
    navPayments: 'అందిన డబ్బు',
    navOutstanding: 'రావలసిన బాకీ',
    navWhatsapp: 'వాట్సాప్',
    navFeedback: 'రేటింగ్',
    navReports: 'నివేదికలు',
    navSettings: 'సెట్టింగ్స్',
    navMore: 'ఇంకా',
    logout: 'లాగౌట్',

    shopLoginTitle: 'షాప్ లాగిన్',
    shopLoginSub: 'మీ ఫోన్ నంబర్ మరియు పాస్‌వర్డ్ నమోదు చేయండి',
    adminLoginTitle: 'మెయిన్ ఓనర్ లాగిన్',
    adminLoginSub: 'సూపర్ అడ్మిన్ పోర్టల్',
    phoneLabel: 'ఫోన్ నంబర్',
    emailOrPhoneLabel: 'ఇమెయిల్ లేదా ఫోన్ నంబర్',
    passwordLabel: 'పాస్‌వర్డ్',
    forgotPassword: 'పాస్‌వర్డ్ మర్చిపోయారా?',
    signIn: 'లాగిన్ అవ్వండి (ఓపెన్)',
    signingIn: 'తెరుస్తోంది...',
    loginVoiceHelp: 'మీ పది అంకెల మొబైల్ నంబర్ మరియు పాస్‌వర్డ్ వేసి నీలి రంగు బటన్ నొక్కండి.',
    adminLoginVoiceHelp: 'అడ్మిన్ ఇమెయిల్ లేదా ఫోన్ నంబర్ మరియు పాస్‌వర్డ్ వేసి నీలి రంగు బటన్ నొక్కండి.',

    dashTitle: 'హోమ్ & రోజువారీ లెక్కలు',
    dashSub: 'పని ప్రారంభించడానికి కింది రంగు బాక్స్‌లపై నొక్కండి.',
    actionAddCustomer: 'కొత్త కస్టమర్',
    actionAddCustomerSub: 'పేరు, ఫోన్ సేవ్ చేయండి',
    actionNewQuote: 'కొత్త అంచనా',
    actionNewQuoteSub: 'కొలతలు & రేటు లెక్క',
    actionPendingMoney: 'బాకీ డబ్బులు',
    actionPendingMoneySub: 'రావలసిన బాకీ చూడండి',
    actionRecordPay: 'డబ్బు జమ',
    actionRecordPaySub: 'రసీదు & లిస్ట్',
    today: 'ఈరోజు',
    thisWeek: 'ఈ వారం',
    thisMonth: 'ఈ నెల',
    allTime: 'మొత్తం',
    custom: 'తేదీ ఎంచుకోండి',

    totalCustomers: 'మొత్తం కస్టమర్లు',
    totalQuotes: 'మొత్తం అంచనాలు',
    acceptedQuotes: 'ఒప్పుకున్నవి',
    rejectedQuotes: 'రద్దు అయినవి',
    pendingQuotes: 'వేచి ఉన్నవి',
    totalInvoices: 'మొత్తం బిల్లులు',
    fullyPaid: 'పూర్తిగా అందినవి',
    totalSales: 'మొత్తం అమ్మకాలు',
    receivedMoney: 'అందిన డబ్బు',
    advancePaid: 'అడ్వాన్స్ డబ్బు',
    pendingMoney: 'రావలసిన బాకీ',
    recentQuotes: 'ఇటీవలి అంచనా బిల్లులు',
    viewAll: 'అన్నీ చూడండి',

    customersTitle: 'కస్టమర్లు',
    customersSub: 'కాల్ చేయడానికి లేదా వాట్సాప్ పంపడానికి ఆకుపచ్చ బటన్ నొక్కండి.',
    addCustomerBtn: '+ కొత్త కస్టమర్',
    callBtn: 'కాల్',
    waBtn: 'వాట్సాప్',
    historyBtn: 'చరిత్ర',
    quoteBtn: 'కొత్త బిల్లు',
    editBtn: 'మార్చండి',

    statusDRAFT: 'డ్రాఫ్ట్',
    statusSENT: 'పంపబడింది',
    statusACCEPTED: 'ఒప్పుకున్నారు',
    statusREJECTED: 'రద్దు',
    statusEXPIRED: 'గడువు ముగిసింది',
    statusACTIVE: 'యాక్టివ్',
    statusINACTIVE: 'ఆఫ్',
    statusUNPAID: 'బాకీ ఉంది',
    statusPARTIALLY_PAID: 'సగం అందింది',
    statusFULLY_PAID: 'పూర్తిగా అందింది',

    stepMade: '1. తయారీ',
    stepSent: '2. వాట్సాప్',
    stepAgreed: '3. ఓకే అయింది',
    stepBilled: '4. బిల్లు',
    stepPaid: '4. డబ్బు పూర్తి',
    sendWhatsApp: 'వాట్సాప్‌లో పంపండి',
    previewPdf: 'బిల్లు చూడండి',
    downloadPdf: 'PDF సేవ్ / షేర్',
    markAccepted: 'కస్టమర్ ఓకే చేశారు',
    reject: 'రద్దు చేయండి',
    makeBill: 'ఫైనల్ బిల్లు చేయండి',
    viewBill: 'బిల్లు చూడండి',
    addPayment: 'డబ్బు జమ చేయండి',
    markWorkDone: 'పని పూర్తయింది',
    sendFeedback: 'రేటింగ్ లింక్ పంపండి',
    readAmount: 'మొత్తం వినండి',
    nextStepLabel: 'తర్వాత చేయాల్సినది:',
  },
  hi: {
    appName: 'निस्सी एल्युमिनियम वर्क्स',
    shopPortal: 'दुकान सेल्स ऐप',
    adminPortal: 'मालिक वेब पोर्टल',
    listen: 'सुनें',
    stop: 'रोकें',
    searchPlaceholder: 'नाम, फोन नंबर, बिल खोजें...',

    navDashboard: 'होम',
    navCustomers: 'ग्राहक',
    navQuotations: 'अनुमान (Quote)',
    navInvoices: 'पक्का बिल',
    navPayments: 'आया पैसा',
    navOutstanding: 'बकाया पैसा',
    navWhatsapp: 'व्हाट्सएप',
    navFeedback: 'रेटिंग',
    navReports: 'रिपोर्ट',
    navSettings: 'सेटिंग्स',
    navMore: 'अन्य',
    logout: 'लॉगआउट',

    shopLoginTitle: 'दुकान लॉगिन',
    shopLoginSub: 'अपना फोन नंबर और पासवर्ड डालें',
    adminLoginTitle: 'मुख्य मालिक लॉगिन',
    adminLoginSub: 'सुपर एडमिन पोर्टल',
    phoneLabel: 'फोन नंबर',
    emailOrPhoneLabel: 'ईमेल या फोन नंबर',
    passwordLabel: 'पासवर्ड',
    forgotPassword: 'पासवर्ड भूल गए?',
    signIn: 'लॉगिन करें (खोलें)',
    signingIn: 'खुल रहा है...',
    loginVoiceHelp: 'अपना 10 अंकों का मोबाइल नंबर और पासवर्ड डालें, फिर नीला बटन दबाएं।',
    adminLoginVoiceHelp: 'एडमिन ईमेल या मोबाइल नंबर और पासवर्ड डालें, फिर नीला बटन दबाएं।',

    dashTitle: 'होम और आज का हिसाब',
    dashSub: 'आसान काम के लिए नीचे रंगीन बटन दबाएं।',
    actionAddCustomer: 'नया ग्राहक',
    actionAddCustomerSub: 'नाम व नंबर जोड़ें',
    actionNewQuote: 'नया कोटेशन',
    actionNewQuoteSub: 'नाप व दाम जोड़ें',
    actionPendingMoney: 'बकाया पैसा',
    actionPendingMoneySub: 'उधार लिस्ट देखें',
    actionRecordPay: 'पैसा जमा',
    actionRecordPaySub: 'रसीद व हिसाब',
    today: 'आज',
    thisWeek: 'इस हफ्ते',
    thisMonth: 'इस महीने',
    allTime: 'सभी समय',
    custom: 'तारीख चुनें',

    totalCustomers: 'कुल ग्राहक',
    totalQuotes: 'कुल कोटेशन',
    acceptedQuotes: 'पक्के हुए',
    rejectedQuotes: 'रद्द हुए',
    pendingQuotes: 'रुके हुए',
    totalInvoices: 'कुल बिल',
    fullyPaid: 'पूरा जमा',
    totalSales: 'कुल बिक्री',
    receivedMoney: 'आया पैसा',
    advancePaid: 'एडवांस मिला',
    pendingMoney: 'बकाया पैसा',
    recentQuotes: 'हाल के कोटेशन',
    viewAll: 'सब देखें',

    customersTitle: 'ग्राहक लिस्ट',
    customersSub: 'सीधे बात करने के लिए हरा कॉल या व्हाट्सएप बटन दबाएं।',
    addCustomerBtn: '+ नया ग्राहक',
    callBtn: 'कॉल',
    waBtn: 'व्हाट्सएप',
    historyBtn: 'हिसाब',
    quoteBtn: 'नया कोटेशन',
    editBtn: 'बदलें',

    statusDRAFT: 'कच्चा',
    statusSENT: 'भेजा गया',
    statusACCEPTED: 'पक्का हुआ',
    statusREJECTED: 'रद्द',
    statusEXPIRED: 'समाप्त',
    statusACTIVE: 'चालू',
    statusINACTIVE: 'बंद',
    statusUNPAID: 'बाकी है',
    statusPARTIALLY_PAID: 'आधा मिला',
    statusFULLY_PAID: 'पूरा मिला',

    stepMade: '1. बना',
    stepSent: '2. भेजा',
    stepAgreed: '3. पक्का',
    stepBilled: '4. बिल बना',
    stepPaid: '4. पूरा जमा',
    sendWhatsApp: 'व्हाट्सएप भेजें',
    previewPdf: 'बिल देखें',
    downloadPdf: 'PDF सेव / शेयर',
    markAccepted: 'ग्राहक मान गया',
    reject: 'रद्द करें',
    makeBill: 'पक्का बिल बनाएं',
    viewBill: 'बिल खोलें',
    addPayment: 'पैसा जमा करें',
    markWorkDone: 'काम पूरा हुआ',
    sendFeedback: 'स्टार रेटिंग मांगें',
    readAmount: 'रकम सुनें',
    nextStepLabel: 'अगला कदम:',
  },
};

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem('nissi_lang');
      return saved && DICT[saved] ? saved : 'en';
    } catch {
      return 'en';
    }
  });

  const setLang = (nextLang) => {
    const valid = DICT[nextLang] ? nextLang : 'en';
    setLangState(valid);
    try {
      localStorage.setItem('nissi_lang', valid);
    } catch {
      // Ignore storage errors
    }
    stopSpeaking();
  };

  useEffect(() => () => stopSpeaking(), []);

  const t = (key) => DICT[lang]?.[key] ?? DICT.en[key] ?? key;

  const speak = (text) => speakText(text, lang);

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, speak, stopSpeaking }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLanguage = () => useContext(LanguageContext);
