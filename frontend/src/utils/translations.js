/**
 * Trilingual localization dictionaries for the Citizen Appointment Portal
 * Languages: English (en), Sinhala (si), Tamil (ta)
 */

export const TRANSLATIONS = {
  en: {
    // Portal Header & Meta
    ministryTitle: "Ministry of Fisheries, Aquatic and Ocean Resources",
    ministrySubtitle: "Official Citizen Appointment Portal • Democratic Socialist Republic of Sri Lanka",
    publicDayBadge: "Official Citizen Public Day: Every Monday",
    portalHeading: "Schedule a Citizen Consultation",
    portalDescription: "Public in-person consultations with the Secretary and Hon. Minister are held exclusively on designated Public Days (Every Monday). Note: The Hon. Minister is available during the morning session only (09:00 AM – 12:30 PM).",
    officerLogin: "Officer Login",

    // Step 1: Officer Selection
    step1Title: "1. Select Designated Officer",
    step1Subtitle: "Choose who you wish to meet",
    officers: {
      Secretary: {
        title: "Secretary of Ministry",
        badge: "Administrative Head",
        description: "Administrative governance, policy inquiries, ministerial circulars & official approvals",
        scheduleNote: "Public Day: Every Monday (Full Day)"
      },
      "Deputy Minister": {
        title: "Hon. Deputy Minister",
        badge: "Ministerial Affairs",
        description: "Public affairs, district coordination, provincial development & citizen delegations",
        scheduleNote: "Public Day: Every Monday (Full Day)"
      },
      Minister: {
        title: "Hon. Cabinet Minister",
        badge: "Executive Leadership",
        description: "High-level policy discussions, special representations & executive review sessions",
        scheduleNote: "Public Day: Every Monday (Morning Session Only)"
      }
    },

    // Step 2: Date & Time Selection
    step2Title: "2. Schedule Date & Time",
    step2DateStep: "Choose Consultation Date *",
    step2TimeStep: "Select 15m Time Slot *",
    loadingSchedule: "Loading Public Day schedule...",
    morningSession: "Morning Session (09:00 AM – 12:45 PM)",
    afternoonSession: "Afternoon Session (02:00 PM – 05:00 PM)",
    ministerMorningOnlyNote: "The Hon. Minister is available for citizen consultations during the morning session only (09:00 AM – 12:30 PM). Afternoon sessions are unavailable.",
    timeSlotBooked: "Booked",
    timeSlotAvailable: "Available",
    timeSlotSelected: "Selected",
    selectDateFirst: "Select a date on the calendar to view available time slots.",

    // Step 3: Citizen Demographic Information
    step3Title: "3. Citizen Details & Consultation Purpose",
    step3Subtitle: "Enter your contact and residential details for appointment registry",
    fullNameLabel: "Full Name *",
    fullNamePlaceholder: "e.g. K.A. Sunimal Perera",
    phoneLabel: "Mobile / Contact Phone *",
    phonePlaceholder: "07X XXX XXXX",
    phoneHelper: "SMS confirmation will be dispatched to this number",
    emailLabel: "Email Address (Optional)",
    emailPlaceholder: "name@example.com",
    emailHelper: "Digital copy of your appointment pass will be emailed",
    nicLabel: "National Identity Card (NIC) / Passport *",
    nicPlaceholder: "e.g. 199512345678 or 951234567V",
    provinceLabel: "Province *",
    selectProvince: "Select Province",
    districtLabel: "District *",
    selectDistrict: "Select District",
    selectProvinceFirst: "Select province first",
    councilLabel: "Divisional Secretariat / Municipal Council *",
    councilPlaceholder: "e.g. Colombo Municipal Council or Kaduwela DS",
    gsDivisionLabel: "Grama Niladhari Division (Optional)",
    gsDivisionPlaceholder: "e.g. Fort / Wellawatta",
    addressLabel: "Permanent Residential Address *",
    addressPlaceholder: "No., Street, Town / City",
    postalCodeLabel: "Postal Code (Optional)",
    postalCodePlaceholder: "e.g. 00100",
    reasonLabel: "Detailed Purpose / Reason for Consultation *",
    reasonPlaceholder: "Briefly explain the matter, context, and any specific ministerial requests you wish to discuss...",

    // Submission
    submitButton: "Submit Appointment Request",
    submittingButton: "Submitting Request...",
    privacyNote: "Information submitted is encrypted and handled in accordance with the Right to Information Act and ministerial privacy standards.",

    // Confirmation Receipt View
    receiptReceived: "Appointment Request Received",
    receiptSubtitle: "Your appointment request has been registered in the ministerial registry and is pending administrative review.",
    refNoLabel: "Official Reference Number",
    copyRef: "Copy Reference",
    copied: "Copied!",
    summaryTitle: "Appointment Summary",
    designatedOffice: "Designated Office",
    dateTimeLabel: "Date & Time",
    citizenNameLabel: "Citizen Name",
    nicSummaryLabel: "NIC / Passport",
    purposeLabel: "Purpose of Consultation",
    instructionsTitle: "Important Instructions for the Citizen",
    instructionsList: [
      "An automated SMS notification has been dispatched to your phone number.",
      "A confirmation notification has also been sent to your email (if provided).",
      "Please bring your original National Identity Card (NIC) or Passport on the day of the consultation.",
      "Arrive at the Ministry Reception 10 minutes prior to your scheduled time slot."
    ],
    bookAnotherButton: "Book Another Appointment",

    // Validation & Messages
    errors: {
      requiredFields: "Please fill in all required fields marked with *.",
      nicInvalid: "Invalid format. Must be a valid Sri Lankan NIC (e.g. 951234567V or 199512345678) or Passport.",
      phoneInvalid: "Invalid format. Must be a valid Sri Lankan phone number (e.g. 07X XXX XXXX or +94 7X XXX XXXX).",
      emailInvalid: "Invalid email format (e.g. name@example.com).",
      generalFormError: "Please correct the errors in the form before submitting.",
      officerUnavailable: "The {officer} is unavailable on {date}. Please choose another available Public Day.",
      publicDayOnly: "Citizen appointments can only be scheduled on designated active Public Days (Every Monday).",
      advanceNotice24h: "Appointments must be booked at least 24 hours in advance. Please select an upcoming Public Day.",
      ministerMorningOnly: "The Hon. Minister is available for public consultations during the morning session only (09:00 AM – 12:30 PM).",
      conflict: "Scheduling Conflict: Another appointment is already booked or ongoing during this time window. Please pick another available time slot.",
      cooldown: "You have already placed an appointment for {officer}.",
      networkError: "Network error: Could not reach the server. Please check your connection and try again."
    },

    // Language names
    langName: "English"
  },

  si: {
    // Portal Header & Meta
    ministryTitle: "ධීවර, ජලජ හා සාගර සම්පත් අමාත්‍යාංශය",
    ministrySubtitle: "නිල මහජන හමුවීම් වෙන්කිරීමේ පද්ධතිය • ශ්‍රී ලංකා ප්‍රජාතාන්ත්‍රික සමාජවාදී ජනරජය",
    publicDayBadge: "නිල මහජන දිනය: සෑම සඳුදා දිනකම (මහජන දිනය)",
    portalHeading: "මහජන හමුවීමක් වෙන්කරවා ගන්න",
    portalDescription: "අමාත්‍යාංශ ලේකම්තුමා සහ ගරු අමාත්‍යතුමා සමඟ මහජන හමුවීම් පැවැත්වෙන්නේ නිල මහජන දිනයන්හිදී පමණි (සෑම සඳුදා දිනකම). විශේෂ සටහන: ගරු අමාත්‍යතුමා හමුවිය හැක්කේ උදෑසන වාරයේදී පමණි (පෙ.ව. 09:00 – ප.ව. 12:30).",
    officerLogin: "නිලධාරී පිවිසුම",

    // Step 1: Officer Selection
    step1Title: "1. හමුවීමට අවශ්‍ය නිලධාරියා තෝරන්න",
    step1Subtitle: "ඔබට හමුවීමට අවශ්‍ය නිලධාරියා තෝරන්න",
    officers: {
      Secretary: {
        title: "අමාත්‍යාංශ ලේකම්තුමා",
        badge: "පරිපාලන ප්‍රධානී",
        description: "පරිපාලන පාලනය, ප්‍රතිපත්ති විමසීම්, අමාත්‍යාංශ චක්‍රලේඛ සහ නිල අනුමැතීන්",
        scheduleNote: "මහජන දිනය: සෑම සඳුදා දිනකම (දවස පුරා)"
      },
      "Deputy Minister": {
        title: "ගරු නියෝජ්‍ය අමාත්‍යතුමා",
        badge: "අමාත්‍යාංශ කටයුතු",
        description: "මහජන කටයුතු, දිස්ත්‍රික් සම්බන්ධීකරණය, පළාත් සංවර්ධනය සහ මහජන නියෝජිත කණ්ඩායම්",
        scheduleNote: "මහජන දිනය: සෑම සඳුදා දිනකම (දවස පුරා)"
      },
      Minister: {
        title: "ගරු කැබිනට් අමාත්‍යතුමා",
        badge: "විධායක නායකත්වය",
        description: "උසස් ප්‍රතිපත්තිමය සාකච්ඡා, විශේෂ නියෝජන සහ විධායක සමාලෝචන සැසි",
        scheduleNote: "මහජන දිනය: සෑම සඳුදා දිනකම (උදෑසන වාරය පමණි)"
      }
    },

    // Step 2: Date & Time Selection
    step2Title: "2. දිනය සහ වේලාව වෙන්කරන්න",
    step2DateStep: "හමුවීමේ දිනය තෝරන්න *",
    step2TimeStep: "මිනිත්තු 15ක වේලාව තෝරන්න *",
    loadingSchedule: "මහජන දින කාලසටහන ලබාගනිමින් පවතී...",
    morningSession: "උදෑසන වාරය (පෙ.ව. 09:00 – ප.ව. 12:45)",
    afternoonSession: "සවස් වාරය (ප.ව. 02:00 – ප.ව. 05:00)",
    ministerMorningOnlyNote: "ගරු අමාත්‍යතුමා හමුවිය හැක්කේ උදෑසන වාරයේදී පමණි (පෙ.ව. 09:00 – ප.ව. 12:30). සවස් වාරයේ හමුවීම් වෙන්කළ නොහැක.",
    timeSlotBooked: "වෙන්කර ඇත",
    timeSlotAvailable: "ලබාගත හැක",
    timeSlotSelected: "තෝරාගෙන ඇත",
    selectDateFirst: "වේලාවන් බැලීමට කරුණාකර දින දර්ශනයෙන් දිනයක් තෝරන්න.",

    // Step 3: Citizen Demographic Information
    step3Title: "3. පුරවැසි තොරතුරු සහ හමුවීමේ අරමුණ",
    step3Subtitle: "හමුවීම ලියාපදිංචි කිරීම සඳහා ඔබගේ සම්බන්ධතා සහ පදිංචි තොරතුරු ඇතුළත් කරන්න",
    fullNameLabel: "සම්පූර්ණ නම *",
    fullNamePlaceholder: "උදා: කේ.ඒ. සුනිමල් පෙරේරා",
    phoneLabel: "ජංගම / සම්බන්ධතා දුරකථන අංකය *",
    phonePlaceholder: "07X XXX XXXX",
    phoneHelper: "SMS තහවුරු කිරීම මෙම අංකයට යවනු ලැබේ",
    emailLabel: "විද්‍යුත් තැපෑල (අවශ්‍ය නම් පමණි)",
    emailPlaceholder: "name@example.com",
    emailHelper: "හමුවීමේ පාස් පතේ ඩිජිටල් පිටපතක් විද්‍යුත් තැපෑලට එවනු ලැබේ",
    nicLabel: "ජාතික හැඳුනුම්පත් අංකය (NIC) / ගමන් බලපත්‍රය *",
    nicPlaceholder: "උදා: 199512345678 හෝ 951234567V",
    provinceLabel: "පළාත *",
    selectProvince: "පළාත තෝරන්න",
    districtLabel: "දිස්ත්‍රික්කය *",
    selectDistrict: "දිස්ත්‍රික්කය තෝරන්න",
    selectProvinceFirst: "පළමුව පළාත තෝරන්න",
    councilLabel: "ප්‍රාදේශීය ලේකම් කාර්යාලය / මහා නගර සභාව *",
    councilPlaceholder: "උදා: කොළඹ මහා නගර සභාව හෝ කඩුවෙල ප්‍රාදේශීය ලේකම් කාර්යාලය",
    gsDivisionLabel: "ග්‍රාම නිලධාරී වසම (අවශ්‍ය නම්)",
    gsDivisionPlaceholder: "උදා: කොටුව / වැල්ලවත්ත",
    addressLabel: "ස්ථිර පදිංචි ලිපිනය *",
    addressPlaceholder: "නො., වීදිය, නගරය",
    postalCodeLabel: "තැපැල් කේතය (අවශ්‍ය නම්)",
    postalCodePlaceholder: "උදා: 00100",
    reasonLabel: "හමුවීමේ අරමුණ / ගැටලුව සවිස්තරාත්මකව *",
    reasonPlaceholder: "ඔබ සාකච්ඡා කිරීමට බලාපොරොත්තු වන කරුණ හෝ අමාත්‍යාංශ ඉල්ලීම කෙටියෙන් පැහැදිලි කරන්න...",

    // Submission
    submitButton: "හමුවීම වෙන්කරවා ගැනීම තහවුරු කරන්න",
    submittingButton: "ඉල්ලීම ලියාපදිංචි වෙමින් පවතී...",
    privacyNote: "ඇතුළත් කරන ලද තොරතුරු ආරක්ෂිතව සංකේතනය කර ඇති අතර තොරතුරු දැනගැනීමේ පනතට සහ අමාත්‍යාංශ රහස්‍යතා ප්‍රමිතීන්ට අනුකූලව හසුරුවනු ලැබේ.",

    // Confirmation Receipt View
    receiptReceived: "හමුවීමේ ඉල්ලීම සාර්ථකව ලියාපදිංචි විය",
    receiptSubtitle: "ඔබගේ හමුවීමේ ඉල්ලීම අමාත්‍යාංශ ලේඛනාගාරයේ ලියාපදිංචි කර ඇති අතර පරිපාලන සමාලෝචනයට යොමු කර ඇත.",
    refNoLabel: "නිල යොමු අංකය (Reference Number)",
    copyRef: "යොමු අංකය පිටපත් කරන්න",
    copied: "පිටපත් විය!",
    summaryTitle: "හමුවීමේ සාරාංශය",
    designatedOffice: "වෙන්කළ නිලධාරියා",
    dateTimeLabel: "දිනය සහ වේලාව",
    citizenNameLabel: "පුරවැසියාගේ නම",
    nicSummaryLabel: "හැඳුනුම්පත් / ගමන් බලපත්‍ර අංකය",
    purposeLabel: "හමුවීමේ අරමුණ",
    instructionsTitle: "පුරවැසියන් සඳහා වැදගත් උපදෙස්",
    instructionsList: [
      "ඔබගේ ජංගම දුරකථන අංකයට ස්වයංක්‍රීය SMS පණිවිඩයක් යවා ඇත.",
      "තහවුරු කිරීමේ පණිවිඩයක් ඔබගේ විද්‍යුත් තැපෑලටද යවා ඇත (ඇතුළත් කර ඇත්නම්).",
      "හමුවීම සඳහා පැමිණෙන විට ඔබගේ මුල් ජාතික හැඳුනුම්පත (NIC) හෝ ගමන් බලපත්‍රය රැගෙන එන්න.",
      "වෙන්කළ වේලාවට මිනිත්තු 10කට පෙර අමාත්‍යාංශ පිළිගැනීමේ කවුන්ටරය වෙත පැමිණෙන්න."
    ],
    bookAnotherButton: "තවත් හමුවීමක් වෙන්කරන්න",

    // Validation & Messages
    errors: {
      requiredFields: "* ලකුණු කර ඇති සියලුම අනිවාර්ය තොරතුරු පුරවන්න.",
      nicInvalid: "වලංගු නොවන හැඳුනුම්පත් අංකයකි. ශ්‍රී ලාංකික හැඳුනුම්පත් (උදා: 951234567V හෝ 199512345678) හෝ ගමන් බලපත්‍ර අංකයක් ඇතුළත් කරන්න.",
      phoneInvalid: "වලංගු නොවන දුරකථන අංකයකි. ශ්‍රී ලාංකික දුරකථන අංකයක් ඇතුළත් කරන්න (උදා: 07X XXX XXXX).",
      emailInvalid: "වලංගු නොවන විද්‍යුත් තැපැල් ලිපිනයකි (උදා: name@example.com).",
      generalFormError: "කරුණාකර පෝරමයේ ඇති දෝෂ නිවැරදි කර නැවත ඉදිරිපත් කරන්න.",
      officerUnavailable: "{date} දින {officer} මහජන හමුවීම් සඳහා නොමැත. කරුණාකර වෙනත් දිනයක් තෝරන්න.",
      publicDayOnly: "මහජන හමුවීම් වෙන්කළ හැක්කේ නිල මහජන දිනවල පමණි (සෑම සඳුදා දිනකම).",
      advanceNotice24h: "හමුවීම් අවම වශයෙන් පැය 24කට පෙර වෙන්කළ යුතුය. කරුණාකර ඉදිරි මහජන දිනයක් තෝරන්න.",
      ministerMorningOnly: "ගරු අමාත්‍යතුමා හමුවිය හැක්කේ උදෑසන වාරයේදී පමණි (පෙ.ව. 09:00 – ප.ව. 12:30).",
      conflict: "වේලාවේ ගැටලුවක්: මෙම කාලසීමාව තුළ වෙනත් හමුවීමක් දැනටමත් වෙන්කර ඇත. කරුණාකර වෙනත් වේලාවක් තෝරන්න.",
      cooldown: "ඔබ දැනටමත් {officer} සඳහා හමුවීමක් වෙන්කර ඇත.",
      networkError: "සම්බන්ධතා දෝෂයකි: සේවාදායකය හා සම්බන්ධ විය නොහැක. කරුණාකර අන්තර්ජාල සම්බන්ධතාවය පරීක්ෂා කරන්න."
    },

    langName: "සිංහල"
  },

  ta: {
    // Portal Header & Meta
    ministryTitle: "கடற்றொழில், நீரியல் மற்றும் பெருங்கடல் வளங்கள் அமைச்சு",
    ministrySubtitle: "அதிகாரபூர்வ பொதுமக்கள் சந்திப்பு முன்பதிவு தளம் • இலங்கை ஜனநாயக சோசலிசக் குடியரசு",
    publicDayBadge: "அதிகாரபூர்வ பொதுமக்கள் தினம்: ஒவ்வொரு திங்கட்கிழமையும்",
    portalHeading: "பொதுமக்கள் ஆலோசனையை முன்பதிவு செய்க",
    portalDescription: "அமைச்சு செயலாளர் மற்றும் கௌரவ அமைச்சருடனான பொதுமக்கள் ஆலோசனைகள் உத்தியோகபூர்வ பொதுமக்கள் தினங்களில் மட்டுமே நடைபெறும் (ஒவ்வொரு திங்கட்கிழமை). குறிப்பு: கௌரவ அமைச்சர் காலை வேளையில் மட்டுமே சந்திப்பிற்கு கிடைப்பார் (காலை 09:00 – மதியம் 12:30).",
    officerLogin: "அதிகாரிகள் உள்நுழைவு",

    // Step 1: Officer Selection
    step1Title: "1. குறிப்பிட்ட அதிகாரியைத் தேர்ந்தெடுக்கவும்",
    step1Subtitle: "நீங்கள் யாரைச் சந்திக்க விரும்புகிறீர்கள் என்பதைத் தேர்ந்தெடுக்கவும்",
    officers: {
      Secretary: {
        title: "அமைச்சு செயலாளர்",
        badge: "நிர்வாகத் தலைவர்",
        description: "நிர்வாக ஆளுகை, கொள்கை விசாரணைகள், அமைச்சு சுற்றறிக்கைகள் மற்றும் உத்தியோகபூர்வ ஒப்புதல்கள்",
        scheduleNote: "பொதுமக்கள் தினம்: ஒவ்வொரு திங்கட்கிழமையும் (முழு நாள்)"
      },
      "Deputy Minister": {
        title: "கௌரவ பிரதி அமைச்சர்",
        badge: "அமைச்சு விவகாரங்கள்",
        description: "பொது விவகாரங்கள், மாவட்ட ஒருங்கிணைப்பு, மாகாண அபிவிருத்தி மற்றும் பொதுமக்கள் பிரதிநிதிகள்",
        scheduleNote: "பொதுமக்கள் தினம்: ஒவ்வொரு திங்கட்கிழமையும் (முழு நாள்)"
      },
      Minister: {
        title: "கௌரவ அமைச்சரவை அமைச்சர்",
        badge: "நிறைவேற்று தலைமை",
        description: "உயர்மட்ட கொள்கை விவாதங்கள், சிறப்பு கோரிக்கைகள் மற்றும் நிறைவேற்று மறுஆய்வு அமர்வுகள்",
        scheduleNote: "பொதுமக்கள் தினம்: ஒவ்வொரு திங்கட்கிழமையும் (காலை வேளை மட்டும்)"
      }
    },

    // Step 2: Date & Time Selection
    step2Title: "2. திகதி மற்றும் நேரத்தை ஒதுக்குக",
    step2DateStep: "ஆலோசனைத் திகதியைத் தேர்ந்தெடுக்கவும் *",
    step2TimeStep: "15 நிமிட நேரத்தைத் தேர்ந்தெடுக்கவும் *",
    loadingSchedule: "பொதுமக்கள் தின அட்டவணை ஏற்றப்படுகிறது...",
    morningSession: "காலை வேளை (காலை 09:00 – மதியம் 12:45)",
    afternoonSession: "மாலை வேளை (பிற்பகல் 02:00 – மாலை 05:00)",
    ministerMorningOnlyNote: "கௌரவ அமைச்சர் காலை வேளையில் மட்டுமே சந்திப்பிற்கு கிடைப்பார் (காலை 09:00 – மதியம் 12:30). மாலை அமர்வுகள் கிடைக்காது.",
    timeSlotBooked: "முன்பதிவு செய்யப்பட்டது",
    timeSlotAvailable: "கிடைக்கக்கூடியது",
    timeSlotSelected: "தெரிவு செய்யப்பட்டது",
    selectDateFirst: "கிடைக்கக்கூடிய நேரங்களைக் காண காலெண்டரில் ஒரு திகதியைத் தேர்ந்தெடுக்கவும்.",

    // Step 3: Citizen Demographic Information
    step3Title: "3. குடிமகன் விபரங்கள் மற்றும் ஆலோசனையின் நோக்கம்",
    step3Subtitle: "முன்பதிவு பதிவிற்காக உங்கள் தொடர்பு மற்றும் வதிவிட விபரங்களை உள்ளிடவும்",
    fullNameLabel: "முழுப் பெயர் *",
    fullNamePlaceholder: "எ.கா. கே.ஏ. சுனிமல் பெரேரா",
    phoneLabel: "கைபேசி / தொடர்பு எண் *",
    phonePlaceholder: "07X XXX XXXX",
    phoneHelper: "எஸ்எம்எஸ் உறுதிப்படுத்தல் இந்த எண்ணிற்கு அனுப்பப்படும்",
    emailLabel: "மின்னஞ்சல் முகவரி (விருப்பத்திற்குரியது)",
    emailPlaceholder: "name@example.com",
    emailHelper: "சந்திப்பு அனுமதிச் சீட்டின் டிஜிட்டல் பிரதி மின்னஞ்சல் செய்யப்படும்",
    nicLabel: "தேசிய அடையாள அட்டை (NIC) / கடவுச்சீட்டு *",
    nicPlaceholder: "எ.கா. 199512345678 அல்லது 951234567V",
    provinceLabel: "மாகாணம் *",
    selectProvince: "மாகாணத்தைத் தேர்ந்தெடுக்கவும்",
    districtLabel: "மாவட்டம் *",
    selectDistrict: "மாவட்டத்தைத் தேர்ந்தெடுக்கவும்",
    selectProvinceFirst: "முதலில் மாகாணத்தைத் தேர்ந்தெடுக்கவும்",
    councilLabel: "பிரதேச செயலகம் / மாநகர சபை *",
    councilPlaceholder: "எ.கா. கொழும்பு மாநகர சபை அல்லது கடுவெல பிரதேச செயலகம்",
    gsDivisionLabel: "கிராம அலுவலர் பிரிவு (விருப்பத்திற்குரியது)",
    gsDivisionPlaceholder: "எ.கா. கோட்டை / வெள்ளவத்தை",
    addressLabel: "நிரந்தர வதிவிட முகவரி *",
    addressPlaceholder: "இல., வீதி, நகரம்",
    postalCodeLabel: "அஞ்சல் குறியீடு (விருப்பத்திற்குரியது)",
    postalCodePlaceholder: "எ.கா. 00100",
    reasonLabel: "ஆலோசனையின் விரிவான நோக்கம் / காரணம் *",
    reasonPlaceholder: "நீங்கள் விவாதிக்க விரும்பும் விடயம், சூழல் மற்றும் அமைச்சு கோரிக்கைகளை சுருக்கமாக விளக்கவும்...",

    // Submission
    submitButton: "முன்பதிவு கோரிக்கையைச் சமர்ப்பிக்கவும்",
    submittingButton: "கோரிக்கை சமர்ப்பிக்கப்படுகிறது...",
    privacyNote: "சமர்ப்பிக்கப்பட்ட தகவல்கள் குறியாக்கம் செய்யப்பட்டு தகவல் அறியும் உரிமைச் சட்டம் மற்றும் அமைச்சு தனியுரிமை தரநிலைகளின்படி கையாளப்படுகின்றன.",

    // Confirmation Receipt View
    receiptReceived: "முன்பதிவு கோரிக்கை பெறப்பட்டது",
    receiptSubtitle: "உங்கள் சந்திப்பு கோரிக்கை அமைச்சு பதிவேட்டில் பதிவு செய்யப்பட்டுள்ளது மற்றும் நிர்வாக மறுஆய்வுக்காக நிலுவையில் உள்ளது.",
    refNoLabel: "உத்தியோகபூர்வ குறிப்பு எண் (Reference Number)",
    copyRef: "குறிப்பை நகலெடுக்கவும்",
    copied: "நகலெடுக்கப்பட்டது!",
    summaryTitle: "சந்திப்பு சுருக்கம்",
    designatedOffice: "குறிப்பிடப்பட்ட அதிகாரி",
    dateTimeLabel: "திகதி & நேரம்",
    citizenNameLabel: "குடிமகன் பெயர்",
    nicSummaryLabel: "அடையாள அட்டை / கடவுச்சீட்டு",
    purposeLabel: "ஆலோசனையின் நோக்கம்",
    instructionsTitle: "குடிமகனுக்கான முக்கியமான வழிமுறைகள்",
    instructionsList: [
      "உங்கள் தொலைபேசி எண்ணிற்கு தானியங்கி எஸ்எம்எஸ் அறிவிப்பு அனுப்பப்பட்டுள்ளது.",
      "உங்கள் மின்னஞ்சலுக்கும் உறுதிப்படுத்தல் அறிவிப்பு அனுப்பப்பட்டுள்ளது (வழங்கப்பட்டிருந்தால்).",
      "ஆலோசனை நாளில் உங்கள் அசல் தேசிய அடையாள அட்டை (NIC) அல்லது கடவுச்சீட்டை எடுத்து வாருங்கள்.",
      "உங்கள் நேரத்திற்கு 10 நிமிடங்களுக்கு முன்னதாக அமைச்சு வரவேற்பறைக்கு வரவும்."
    ],
    bookAnotherButton: "மற்றொரு சந்திப்பை முன்பதிவு செய்க",

    // Validation & Messages
    errors: {
      requiredFields: "* என குறிக்கப்பட்ட அனைத்து கட்டாய புலங்களையும் நிரப்பவும்.",
      nicInvalid: "செல்லுபடியாகாத வடிவம். சரியான இலங்கை அடையாள அட்டை (எ.கா. 951234567V அல்லது 199512345678) அல்லது கடவுச்சீட்டை உள்ளிடவும்.",
      phoneInvalid: "செல்லுபடியாகாத தொலைபேசி எண். சரியான இலங்கை தொலைபேசி எண்ணை உள்ளிடவும் (எ.கா. 07X XXX XXXX).",
      emailInvalid: "செல்லுபடியாகாத மின்னஞ்சல் வடிவம் (எ.கா. name@example.com).",
      generalFormError: "படிவத்தில் உள்ள பிழைகளை சரிசெய்து மீண்டும் சமர்ப்பிக்கவும்.",
      officerUnavailable: "{date} அன்று {officer} ஆலோசனைகளுக்கு கிடைக்கவில்லை. தயவுசெய்து மற்றொரு பொது தினத்தைத் தேர்ந்தெடுக்கவும்.",
      publicDayOnly: "பொதுமக்கள் சந்திப்புகளை உத்தியோகபூர்வ பொதுமக்கள் தினங்களில் மட்டுமே திட்டமிட முடியும் (ஒவ்வொரு திங்கட்கிழமை).",
      advanceNotice24h: "சந்திப்புகள் குறைந்தது 24 மணி நேரத்திற்கு முன்னதாக முன்பதிவு செய்யப்பட வேண்டும். வரவிருக்கும் பொது தினத்தைத் தேர்ந்தெடுக்கவும்.",
      ministerMorningOnly: "கௌரவ அமைச்சர் காலை வேளையில் மட்டுமே சந்திப்பிற்கு கிடைப்பார் (காலை 09:00 – மதியம் 12:30).",
      conflict: "திட்டமிடல் முரண்பாடு: இந்த நேரத்தில் மற்றொரு சந்திப்பு ஏற்கனவே முன்பதிவு செய்யப்பட்டுள்ளது. தயவுசெய்து வேறொரு நேரத்தைத் தேர்ந்தெடுக்கவும்.",
      cooldown: "நீங்கள் ஏற்கனவே {officer} சந்திப்பை பதிவு செய்துள்ளீர்கள்.",
      networkError: "பிணைய பிழை: சேவையகத்தை அணுக முடியவில்லை. உங்கள் இணைப்பைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்."
    },

    langName: "தமிழ்"
  }
}

export const PROVINCES_LOCALIZED = {
  Western: { en: "Western", si: "බස්නාහිර", ta: "மேல்" },
  Central: { en: "Central", si: "මධ්‍යම", ta: "மத்திய" },
  Southern: { en: "Southern", si: "දකුණ", ta: "தென்" },
  Northern: { en: "Northern", si: "උතුර", ta: "வட" },
  Eastern: { en: "Eastern", si: "නැගෙනහිර", ta: "கிழக்கு" },
  "North Western": { en: "North Western", si: "වයඹ", ta: "வடமேல்" },
  "North Central": { en: "North Central", si: "උතුරු මැද", ta: "வடமத்திய" },
  Uva: { en: "Uva", si: "ඌව", ta: "ஊவா" },
  Sabaragamuwa: { en: "Sabaragamuwa", si: "සබරගමුව", ta: "சப்ரகமுவ" }
}

export const DISTRICTS_LOCALIZED = {
  Colombo: { en: "Colombo", si: "කොළඹ", ta: "கொழும்பு" },
  Gampaha: { en: "Gampaha", si: "ගම්පහ", ta: "கம்பஹா" },
  Kalutara: { en: "Kalutara", si: "කළුතර", ta: "களுத்துறை" },
  Kandy: { en: "Kandy", si: "මහනුවර", ta: "கண்டி" },
  Matale: { en: "Matale", si: "මාතලේ", ta: "மாத்தளை" },
  "Nuwara Eliya": { en: "Nuwara Eliya", si: "නුවරඑළිය", ta: "நுவரெலியா" },
  Galle: { en: "Galle", si: "ගාල්ල", ta: "காலி" },
  Matara: { en: "Matara", si: "මාතර", ta: "மாத்தறை" },
  Hambantota: { en: "Hambantota", si: "හම්බන්තොට", ta: "அம்பாந்தோட்டை" },
  Jaffna: { en: "Jaffna", si: "යාපනය", ta: "யாழ்ப்பாணம்" },
  Kilinochchi: { en: "Kilinochchi", si: "කිලිනොච්චිය", ta: "கிளிநொச்சி" },
  Mannar: { en: "Mannar", si: "මන්නාරම", ta: "மன்னார்" },
  Vavuniya: { en: "Vavuniya", si: "වවුනියාව", ta: "வவுனியா" },
  Mullaitivu: { en: "Mullaitivu", si: "මුලතිව්", ta: "முல்லைத்தீவு" },
  Ampara: { en: "Ampara", si: "අම්පාර", ta: "அம்பாறை" },
  Batticaloa: { en: "Batticaloa", si: "මඩකලපුව", ta: "மட்டக்களப்பு" },
  Trincomalee: { en: "Trincomalee", si: "ත්‍රිකුණාමලය", ta: "திருகோணமலை" },
  Kurunegala: { en: "Kurunegala", si: "කුරුණෑගල", ta: "குருநாகல்" },
  Puttalam: { en: "Puttalam", si: "පුත්තලම", ta: "புத்தளம்" },
  Anuradhapura: { en: "Anuradhapura", si: "අනුරාධපුරය", ta: "அனுராதபுரம்" },
  Polonnaruwa: { en: "Polonnaruwa", si: "පොළොන්නරුව", ta: "பொலன்னறுவை" },
  Badulla: { en: "Badulla", si: "බදුල්ල", ta: "பதுளை" },
  Moneragala: { en: "Moneragala", si: "මොණරාගල", ta: "மொனராகலை" },
  Kegalle: { en: "Kegalle", si: "කෑගල්ල", ta: "கேகாலை" },
  Ratnapura: { en: "Ratnapura", si: "රත්නපුර", ta: "இரத்தினபுரி" }
}

export const OFFICER_NAMES_LOCALIZED = {
  Secretary: { en: "Secretary", si: "අමාත්‍යාංශ ලේකම්තුමා", ta: "அமைச்சு செயலாளர்" },
  "Deputy Minister": { en: "Deputy Minister", si: "නියෝජ්‍ය අමාත්‍යතුමා", ta: "பிரதி அமைச்சர்" },
  Minister: { en: "Minister", si: "ගරු අමාත්‍යතුමා", ta: "கௌரவ அமைச்சர்" }
}

