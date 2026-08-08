/**
 * מאגר המדינות של Seek Flags
 * iso  — קוד המדינה כפי ש-flagcdn.com מצפה לו (אותיות קטנות)
 * name — השם העברי שהשחקן צריך להקליד (רווח = פער בין מילים, לא מלבן)
 * level — 1 קל · 2 בינוני · 3 מאתגר
 */
const COUNTRIES = [
  // ── אירופה ──────────────────────────────────────────────
  { iso: 'il', name: 'ישראל', capital: 'ירושלים', continent: 'אסיה', population: '9.8 מיליון', fact: 'ים המלח שבישראל הוא המקום הנמוך ביותר על פני כדור הארץ.', level: 1 },
  { iso: 'fr', name: 'צרפת', capital: 'פריז', continent: 'אירופה', population: '68 מיליון', fact: 'מגדל אייפל גדל בכ-15 סנטימטרים בקיץ, כי המתכת מתרחבת בחום.', level: 1 },
  { iso: 'it', name: 'איטליה', capital: 'רומא', continent: 'אירופה', population: '59 מיליון', fact: 'הפיצה נולדה בעיר נאפולי שבאיטליה.', level: 1 },
  { iso: 'es', name: 'ספרד', capital: 'מדריד', continent: 'אירופה', population: '48 מיליון', fact: 'בספרד יש מסורת של "סייסטה" — הפסקת מנוחה באמצע היום.', level: 1 },
  { iso: 'de', name: 'גרמניה', capital: 'ברלין', continent: 'אירופה', population: '84 מיליון', fact: 'בגרמניה יש יותר מ-20 אלף טירות עתיקות.', level: 1 },
  { iso: 'gb', name: 'אנגליה', capital: 'לונדון', continent: 'אירופה', population: '67 מיליון', fact: 'שעון הביג בן בלונדון מצלצל כבר יותר מ-160 שנה.', level: 1 },
  { iso: 'gr', name: 'יוון', capital: 'אתונה', continent: 'אירופה', population: '10 מיליון', fact: 'המשחקים האולימפיים הראשונים התקיימו ביוון לפני כ-2,800 שנה.', level: 1 },
  { iso: 'pt', name: 'פורטוגל', capital: 'ליסבון', continent: 'אירופה', population: '10 מיליון', fact: 'פורטוגל מייצרת יותר משעם מכל מדינה אחרת בעולם.', level: 2 },
  { iso: 'nl', name: 'הולנד', capital: 'אמסטרדם', continent: 'אירופה', population: '18 מיליון', fact: 'בהולנד יש יותר אופניים מאשר אנשים!', level: 2 },
  { iso: 'be', name: 'בלגיה', capital: 'בריסל', continent: 'אירופה', population: '12 מיליון', fact: 'בלגיה מפורסמת בשוקולד — יש בה יותר מ-2,000 חנויות שוקולד.', level: 2 },
  { iso: 'ch', name: 'שווייץ', capital: 'ברן', continent: 'אירופה', population: '9 מיליון', fact: 'שווייץ היא הבית של הרי האלפים ושל השוקולד החלב הראשון בעולם.', level: 2 },
  { iso: 'at', name: 'אוסטריה', capital: 'וינה', continent: 'אירופה', population: '9 מיליון', fact: 'המלחין המפורסם מוצרט נולד באוסטריה.', level: 2 },
  { iso: 'se', name: 'שוודיה', capital: 'שטוקהולם', continent: 'אירופה', population: '10 מיליון', fact: 'משחקי הלגו לא — אבל חנויות איקאה כן — נולדו בשוודיה.', level: 2 },
  { iso: 'no', name: 'נורווגיה', capital: 'אוסלו', continent: 'אירופה', population: '5.5 מיליון', fact: 'בקיץ השמש בצפון נורווגיה לא שוקעת כלל — קוראים לזה "שמש חצות".', level: 2 },
  { iso: 'dk', name: 'דנמרק', capital: 'קופנהגן', continent: 'אירופה', population: '6 מיליון', fact: 'קוביות הלגו הומצאו בדנמרק בשנת 1949.', level: 2 },
  { iso: 'fi', name: 'פינלנד', capital: 'הלסינקי', continent: 'אירופה', population: '5.6 מיליון', fact: 'בפינלנד יש יותר מ-180 אלף אגמים.', level: 2 },
  { iso: 'is', name: 'איסלנד', capital: 'רייקיאוויק', continent: 'אירופה', population: '390 אלף', fact: 'באיסלנד יש הרי געש וקרחונים זה לצד זה.', level: 3 },
  { iso: 'ie', name: 'אירלנד', capital: 'דבלין', continent: 'אירופה', population: '5.3 מיליון', fact: 'אירלנד מכונה "האי הירוק" בגלל הדשא הירוק שלה כל השנה.', level: 2 },
  { iso: 'pl', name: 'פולין', capital: 'ורשה', continent: 'אירופה', population: '37 מיליון', fact: 'בפולין נמצא אחד מיערות העד האחרונים באירופה.', level: 2 },
  { iso: 'cz', name: "צ'כיה", capital: 'פראג', continent: 'אירופה', population: '11 מיליון', fact: 'בפראג נמצא שעון אסטרונומי בן יותר מ-600 שנה שעדיין עובד.', level: 3 },
  { iso: 'hu', name: 'הונגריה', capital: 'בודפשט', continent: 'אירופה', population: '9.6 מיליון', fact: 'קוביית הרוביק הומצאה בהונגריה.', level: 2 },
  { iso: 'ro', name: 'רומניה', capital: 'בוקרשט', continent: 'אירופה', population: '19 מיליון', fact: 'ברומניה נמצא טירת דרקולה המפורסמת.', level: 2 },
  { iso: 'ru', name: 'רוסיה', capital: 'מוסקבה', continent: 'אירופה', population: '144 מיליון', fact: 'רוסיה היא המדינה הגדולה בעולם — היא משתרעת על 11 אזורי זמן!', level: 1 },
  { iso: 'ua', name: 'אוקראינה', capital: 'קייב', continent: 'אירופה', population: '38 מיליון', fact: 'אוקראינה מכונה "סלסלת הלחם של אירופה" בזכות שדות החיטה שלה.', level: 2 },
  { iso: 'tr', name: 'טורקיה', capital: 'אנקרה', continent: 'אסיה', population: '85 מיליון', fact: 'העיר איסטנבול נמצאת בשתי יבשות בו-זמנית — אירופה ואסיה.', level: 2 },

  // ── אסיה ────────────────────────────────────────────────
  { iso: 'jp', name: 'יפן', capital: 'טוקיו', continent: 'אסיה', population: '124 מיליון', fact: 'ביפן יש יותר מ-6,800 איים!', level: 1 },
  { iso: 'cn', name: 'סין', capital: 'בייג׳ינג', continent: 'אסיה', population: '1.4 מיליארד', fact: 'החומה הסינית הגדולה נמתחת על יותר מ-21 אלף קילומטרים.', level: 1 },
  { iso: 'in', name: 'הודו', capital: 'ניו דלהי', continent: 'אסיה', population: '1.43 מיליארד', fact: 'הודו היא המדינה עם הכי הרבה תושבים בעולם.', level: 1 },
  { iso: 'kr', name: 'קוריאה', capital: 'סיאול', continent: 'אסיה', population: '52 מיליון', fact: 'בקוריאה הדרומית האינטרנט הוא מהמהירים בעולם.', level: 2 },
  { iso: 'th', name: 'תאילנד', capital: 'בנגקוק', continent: 'אסיה', population: '72 מיליון', fact: 'תאילנד היא המדינה היחידה בדרום-מזרח אסיה שמעולם לא נכבשה.', level: 2 },
  { iso: 'vn', name: 'וייטנאם', capital: 'האנוי', continent: 'אסיה', population: '99 מיליון', fact: 'וייטנאם היא היצואנית השנייה בגודלה של קפה בעולם.', level: 3 },
  { iso: 'id', name: 'אינדונזיה', capital: "ג'קרטה", continent: 'אסיה', population: '278 מיליון', fact: 'אינדונזיה מורכבת מיותר מ-17 אלף איים.', level: 3 },
  { iso: 'ph', name: 'פיליפינים', capital: 'מנילה', continent: 'אסיה', population: '117 מיליון', fact: 'בפיליפינים מדברים יותר מ-170 שפות שונות.', level: 3 },
  { iso: 'my', name: 'מלזיה', capital: 'קואלה לומפור', continent: 'אסיה', population: '34 מיליון', fact: 'במלזיה גדל הפרח הגדול בעולם — הרפלסיה, בקוטר של מטר!', level: 3 },
  { iso: 'sg', name: 'סינגפור', capital: 'סינגפור', continent: 'אסיה', population: '6 מיליון', fact: 'סינגפור היא מדינה שהיא בעצם עיר אחת גדולה.', level: 3 },
  { iso: 'np', name: 'נפאל', capital: 'קטמנדו', continent: 'אסיה', population: '31 מיליון', fact: 'ההר הגבוה בעולם, האוורסט, נמצא בנפאל — 8,849 מטר.', level: 3 },
  { iso: 'ir', name: 'איראן', capital: 'טהרן', continent: 'אסיה', population: '89 מיליון', fact: 'איראן נקראה בעבר "פרס" והיא אחת התרבויות העתיקות בעולם.', level: 2 },
  { iso: 'sa', name: 'ערב הסעודית', capital: 'ריאד', continent: 'אסיה', population: '37 מיליון', fact: 'רוב שטחה של ערב הסעודית מכוסה במדבר חול.', level: 3 },
  { iso: 'ae', name: 'איחוד האמירויות', capital: 'אבו דאבי', continent: 'אסיה', population: '9.5 מיליון', fact: 'הבניין הגבוה בעולם, בורג׳ ח׳ליפה, נמצא בדובאי — 828 מטר.', level: 3 },
  { iso: 'jo', name: 'ירדן', capital: 'עמאן', continent: 'אסיה', population: '11 מיליון', fact: 'בירדן נמצאת פטרה — עיר עתיקה שחצובה כולה בסלע ורוד.', level: 2 },
  { iso: 'eg', name: 'מצרים', capital: 'קהיר', continent: 'אפריקה', population: '112 מיליון', fact: 'הפירמידות של גיזה נבנו לפני יותר מ-4,500 שנה.', level: 1 },
  { iso: 'cy', name: 'קפריסין', capital: 'ניקוסיה', continent: 'אירופה', population: '1.3 מיליון', fact: 'קפריסין היא האי השלישי בגודלו בים התיכון.', level: 3 },

  // ── אמריקה ──────────────────────────────────────────────
  { iso: 'us', name: 'ארצות הברית', capital: 'וושינגטון', continent: 'צפון אמריקה', population: '335 מיליון', fact: 'בדגל ארצות הברית יש 50 כוכבים — אחד לכל מדינה.', level: 1 },
  { iso: 'ca', name: 'קנדה', capital: 'אוטווה', continent: 'צפון אמריקה', population: '39 מיליון', fact: 'בקנדה יש יותר אגמים מבכל שאר מדינות העולם ביחד.', level: 1 },
  { iso: 'mx', name: 'מקסיקו', capital: 'מקסיקו סיטי', continent: 'צפון אמריקה', population: '129 מיליון', fact: 'השוקולד והתירס התגלו לראשונה במקסיקו.', level: 1 },
  { iso: 'br', name: 'ברזיל', capital: 'ברזיליה', continent: 'דרום אמריקה', population: '216 מיליון', fact: 'יער האמזונס שבברזיל מייצר חלק גדול מהחמצן בעולם.', level: 1 },
  { iso: 'ar', name: 'ארגנטינה', capital: 'בואנוס איירס', continent: 'דרום אמריקה', population: '46 מיליון', fact: 'ריקוד הטנגו נולד ברחובות ארגנטינה.', level: 2 },
  { iso: 'cl', name: "צ'ילה", capital: 'סנטיאגו', continent: 'דרום אמריקה', population: '20 מיליון', fact: 'צ׳ילה היא המדינה הארוכה והצרה בעולם — 4,300 ק״מ אורך.', level: 3 },
  { iso: 'pe', name: 'פרו', capital: 'לימה', continent: 'דרום אמריקה', population: '34 מיליון', fact: 'בפרו נמצאת מאצ׳ו פיצ׳ו — עיר אינקה עתיקה על ראש הר.', level: 2 },
  { iso: 'co', name: 'קולומביה', capital: 'בוגוטה', continent: 'דרום אמריקה', population: '52 מיליון', fact: 'קולומביה מגדלת חלק גדול מפולי הקפה של העולם.', level: 3 },
  { iso: 've', name: 'ונצואלה', capital: 'קראקס', continent: 'דרום אמריקה', population: '28 מיליון', fact: 'המפל הגבוה בעולם, אנג׳ל, נמצא בוונצואלה — 979 מטר.', level: 3 },
  { iso: 'uy', name: 'אורוגוואי', capital: 'מונטווידאו', continent: 'דרום אמריקה', population: '3.4 מיליון', fact: 'באורוגוואי יש יותר פרות מאנשים — פי שלושה!', level: 3 },
  { iso: 'cu', name: 'קובה', capital: 'הוואנה', continent: 'צפון אמריקה', population: '11 מיליון', fact: 'בקובה עדיין נוסעות מכוניות אמריקאיות מהשנות ה-50.', level: 2 },

  // ── אפריקה ──────────────────────────────────────────────
  { iso: 'za', name: 'דרום אפריקה', capital: 'פרטוריה', continent: 'אפריקה', population: '60 מיליון', fact: 'לדרום אפריקה יש שלוש ערי בירה ו-11 שפות רשמיות.', level: 2 },
  { iso: 'ma', name: 'מרוקו', capital: 'רבאט', continent: 'אפריקה', population: '38 מיליון', fact: 'במרוקו נמצא חלק ממדבר סהרה — המדבר החם הגדול בעולם.', level: 2 },
  { iso: 'ke', name: 'קניה', capital: 'ניירובי', continent: 'אפריקה', population: '55 מיליון', fact: 'בקניה חיים אריות, פילים וג׳ירפות בשמורות טבע ענקיות.', level: 2 },
  { iso: 'ng', name: 'ניגריה', capital: 'אבוג׳ה', continent: 'אפריקה', population: '224 מיליון', fact: 'ניגריה היא המדינה עם הכי הרבה תושבים באפריקה.', level: 3 },
  { iso: 'et', name: 'אתיופיה', capital: 'אדיס אבבה', continent: 'אפריקה', population: '126 מיליון', fact: 'הקפה התגלה לראשונה באתיופיה לפני מאות שנים.', level: 2 },
  { iso: 'tz', name: 'טנזניה', capital: 'דודומה', continent: 'אפריקה', population: '67 מיליון', fact: 'ההר הגבוה באפריקה, קילימנג׳רו, נמצא בטנזניה.', level: 3 },
  { iso: 'gh', name: 'גאנה', capital: 'אקרה', continent: 'אפריקה', population: '34 מיליון', fact: 'גאנה היא אחת היצואניות הגדולות בעולם של קקאו לשוקולד.', level: 3 },
  { iso: 'tn', name: 'תוניסיה', capital: 'תוניס', continent: 'אפריקה', population: '12 מיליון', fact: 'בתוניסיה צולמו סצנות מסרטי "מלחמת הכוכבים".', level: 3 },
  { iso: 'sn', name: 'סנגל', capital: 'דקאר', continent: 'אפריקה', population: '18 מיליון', fact: 'עץ הבאובב, שנראה כאילו הוא הפוך, הוא סמל לאומי בסנגל.', level: 3 },

  // ── אוקיאניה ────────────────────────────────────────────
  { iso: 'au', name: 'אוסטרליה', capital: 'קנברה', continent: 'אוקיאניה', population: '26 מיליון', fact: 'באוסטרליה חיים קנגורו וקואלה שלא נמצאים בשום מקום אחר בטבע.', level: 1 },
  { iso: 'nz', name: 'ניו זילנד', capital: 'ולינגטון', continent: 'אוקיאניה', population: '5.2 מיליון', fact: 'בניו זילנד יש פי חמישה יותר כבשים מאשר בני אדם.', level: 2 },
  { iso: 'fj', name: 'פיג׳י', capital: 'סובה', continent: 'אוקיאניה', population: '930 אלף', fact: 'פיג׳י מורכבת מ-333 איים טרופיים.', level: 3 },
];

/** כתובת הדגל. יושבת כאן כי קודי ה-iso למעלה נכתבו בדיוק בפורמט
    ש-flagcdn מצפה לו — כך שכל מה שקשור לפורמט הזה נמצא בקובץ אחד. */
const FLAG_URL = (iso, w) => `https://flagcdn.com/w${w || 320}/${iso}.png`;

// זמין גם ל-<script> רגיל וגם למודולים
if (typeof window !== 'undefined') {
  window.COUNTRIES = COUNTRIES;
  window.FLAG_URL = FLAG_URL;
}
