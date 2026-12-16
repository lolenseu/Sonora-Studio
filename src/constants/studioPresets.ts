import {
  DialogueSpeaker,
  DialogueTurn,
  LanguageOption,
  SamplePrompt,
  VoiceProfile,
} from "../types";

export const VOICE_PROFILES: VoiceProfile[] = [
  {
    id: "Kore",
    name: "Kore",
    pinoyAlias: "Katrina",
    gender: "female",
    register: "Firm · Alto",
    character: "Malinaw at matatag para sa Tagalog news at opisyal na balita",
    sampleLine:
      "Good morning. This is Kore speaking with a clear, steady studio cadence.",
    filipinoSampleLine:
      "Magandang araw! Ako si Katrina, handang maghatid ng malinaw at maayos na pagbasa para sa iyong kwento o balita.",
  },
  {
    id: "Aoede",
    name: "Aoede",
    pinoyAlias: "Maya",
    gender: "female",
    register: "Warm · Breezy",
    character: "Mainit at natural para sa kwentuhan, lifestyle, at audiobook",
    sampleLine:
      "Hi, I'm Aoede. A warm, welcoming voice built for engaging stories.",
    filipinoSampleLine:
      "Kumusta! Ako si Maya. Mainit at magaan ang tunog para sa mga kwentong Pinoy at podcast.",
  },
  {
    id: "Leda",
    name: "Leda",
    pinoyAlias: "Tala",
    gender: "female",
    register: "Youthful · Bright",
    character: "Bata at masiglang boses para sa vlog, ads, at social clips",
    sampleLine:
      "Hey everyone! I'm Leda, bringing youthful energy to every line.",
    filipinoSampleLine:
      "Uy, hello guys! Ako si Tala, bagay sa mga masiglang Taglish vlog at commercial.",
  },
  {
    id: "Zephyr",
    name: "Zephyr",
    pinoyAlias: "Amihan",
    gender: "female",
    register: "Bright · Soprano",
    character: "Banayad at maliwanag para sa mga gabay at pang-kalmadong audio",
    sampleLine:
      "Hello, I'm Zephyr. Light pacing and effortless clarity for calm narration.",
    filipinoSampleLine:
      "Kumusta, ako si Amihan. Banayad at magaan pakinggan para sa mga gabay at tahimik na pagbabasa.",
  },
  {
    id: "Sulafat",
    name: "Sulafat",
    pinoyAlias: "Diwa",
    gender: "female",
    register: "Warm · Middle",
    character: "Malambing at nakakaaliw para sa kwentuhan at drama",
    sampleLine:
      "Welcome in. I'm Sulafat, offering a warm and grounded presence.",
    filipinoSampleLine:
      "Magandang gabi. Ako si Diwa, handang samahan ka sa isang taos-pusong salaysay.",
  },
  {
    id: "Callirrhoe",
    name: "Callirrhoe",
    pinoyAlias: "Marisol",
    gender: "female",
    register: "Easy-going · Middle",
    character: "Palakaibigan at relaks na tono para sa pang-araw-araw na usapan",
    sampleLine:
      "Hey there, I'm Callirrhoe. Relaxed, conversational, and easy to follow.",
    filipinoSampleLine:
      "Tara, kwentuhan tayo! Ako si Marisol, natural at hindi nakakapagod pakinggan.",
  },
  {
    id: "Autonoe",
    name: "Autonoe",
    pinoyAlias: "Ligaya",
    gender: "female",
    register: "Bright · Cheerful",
    character: "Masayahin at puno ng sigla para sa promosyon at host reads",
    sampleLine:
      "Hi! I'm Autonoe, bringing an upbeat and cheerful spark to your script.",
    filipinoSampleLine:
      "Magandang umaga! Ako si Ligaya, laging masaya at puno ng good vibes sa bawat linya.",
  },
  {
    id: "Despina",
    name: "Despina",
    pinoyAlias: "Mayumi",
    gender: "female",
    register: "Smooth · Gentle",
    character: "Swabe at pino para sa customer care at instructional guides",
    sampleLine:
      "Hello, I'm Despina. Smooth, steady, and reassuring from start to finish.",
    filipinoSampleLine:
      "Mabuhay! Ako si Mayumi, swabe at maingat ang bigkas para sa malinaw na gabay.",
  },
  {
    id: "Erinome",
    name: "Erinome",
    pinoyAlias: "Clarissa",
    gender: "female",
    register: "Clear · Crisp",
    character: "Matulis ang diksyon para sa edukasyon, e-learning, at IVR",
    sampleLine:
      "This is Erinome. Crisp articulation designed for clarity and learning.",
    filipinoSampleLine:
      "Ako si Clarissa. Malinaw at eksakto ang bawat pantig para sa pagtuturo at tutorial.",
  },
  {
    id: "Laomedeia",
    name: "Laomedeia",
    pinoyAlias: "Bituin",
    gender: "female",
    register: "Upbeat · Lively",
    character: "Mabilis at masigla para sa lifestyle segments at trailers",
    sampleLine:
      "Hey! I'm Laomedeia, ready to keep your listeners hooked from word one.",
    filipinoSampleLine:
      "Hello mga kaibigan! Ako si Bituin, buhay na buhay para sa iyong bagong video.",
  },
  {
    id: "Achernar",
    name: "Achernar",
    pinoyAlias: "Hiraya",
    gender: "female",
    register: "Soft · Airy",
    character: "Malambot at tahimik para sa tula, pagninilay, at pagtulog",
    sampleLine:
      "Take a breath. I'm Achernar, here with a soft and unhurried tone.",
    filipinoSampleLine:
      "Ipikit ang mga mata at magpahinga. Ako si Hiraya, marahan at payapa.",
  },
  {
    id: "Gacrux",
    name: "Gacrux",
    pinoyAlias: "Elena",
    gender: "female",
    register: "Mature · Poised",
    character: "May karanasan at kagalang-galang para sa dokumentaryo",
    sampleLine:
      "I'm Gacrux. Thoughtful, composed, and rich with seasoned authority.",
    filipinoSampleLine:
      "Ako si Elena. Isang hinog at mapagkakatiwalaang boses para sa mahahalagang ulat.",
  },
  {
    id: "Vindemiatrix",
    name: "Vindemiatrix",
    pinoyAlias: "Sining",
    gender: "female",
    register: "Gentle · Reflective",
    character: "Magalang at mahinahon para sa panitikan at kwentong bayan",
    sampleLine:
      "Hello, I'm Vindemiatrix. Gentle cadence tailored for literary narration.",
    filipinoSampleLine:
      "Magandang araw. Ako si Sining, banayad na tinig para sa mga tula at kwento.",
  },
  {
    id: "Puck",
    name: "Puck",
    pinoyAlias: "Marco",
    gender: "male",
    register: "Upbeat · Tenor",
    character: "Masigla at natural para sa mga Pinoy podcast at kuwentuhan",
    sampleLine:
      "Hey there! I'm Puck, ready to bring bright momentum to your next script.",
    filipinoSampleLine:
      "Uy, kumusta! Ako si Marco, masigla at natural para sa mga podcast, vlog, at kuwentuhang Pinoy.",
  },
  {
    id: "Charon",
    name: "Charon",
    pinoyAlias: "Lakan",
    gender: "male",
    register: "Informative · Baritone",
    character: "Malalim at mahinahon para sa dokumentaryo at seryosong salaysay",
    sampleLine:
      "This is Charon. A calm, resonant tone built for long-form storytelling.",
    filipinoSampleLine:
      "Ito si Lakan. Isang malalim at mahinahon na boses na bagay sa mga dokumentaryo at seryosong salaysay.",
  },
  {
    id: "Fenrir",
    name: "Fenrir",
    pinoyAlias: "Bagani",
    gender: "male",
    register: "Excitable · Baritone",
    character: "Buo at diretsong pagbigkas para sa anunsyo at patalastas",
    sampleLine:
      "Fenrir here. Sharp diction and natural presence for high-impact reads.",
    filipinoSampleLine:
      "Ako si Bagani. Buo at diretsong pagbigkas para sa mga anunsyo, paalala, at patalastas.",
  },
  {
    id: "Orus",
    name: "Orus",
    pinoyAlias: "Bayani",
    gender: "male",
    register: "Firm · Commanding",
    character: "Matatag at may awtoridad para sa balita at opisyal na mensahe",
    sampleLine:
      "This is Orus. Grounded, decisive, and clear in every announcement.",
    filipinoSampleLine:
      "Mabuhay! Ako si Bayani, buo at matatag para sa pangunahing balita at pahayag.",
  },
  {
    id: "Iapetus",
    name: "Iapetus",
    pinoyAlias: "Gabriel",
    gender: "male",
    register: "Clear · Lower-mid",
    character: "Malinis at prangka para sa explainer videos at balitang bayan",
    sampleLine:
      "Hi, I'm Iapetus. Clean, steady delivery built for technical and news reads.",
    filipinoSampleLine:
      "Magandang umaga. Ako si Gabriel, direkta at malinaw magpaliwanag sa Tagalog.",
  },
  {
    id: "Umbriel",
    name: "Umbriel",
    pinoyAlias: "Rafael",
    gender: "male",
    register: "Easy-going · Warm",
    character: "Kalma at kaswal para sa usapang kape, radyo, at kwentuhan",
    sampleLine:
      "Hey, I'm Umbriel. Unhurried, warm, and natural in conversation.",
    filipinoSampleLine:
      "O, kamusta ka na? Ako si Rafael, relaks lang na kausap sa bawat kwento.",
  },
  {
    id: "Algieba",
    name: "Algieba",
    pinoyAlias: "Mateo",
    gender: "male",
    register: "Smooth · Deep",
    character: "Swabeng malalim na boses para sa late-night radio at narration",
    sampleLine:
      "Good evening, I'm Algieba. Smooth, rich tone made for late-night stories.",
    filipinoSampleLine:
      "Magandang gabi. Ako si Mateo, swabeng boses para sa tahimik na pakikinig.",
  },
  {
    id: "Enceladus",
    name: "Enceladus",
    pinoyAlias: "Alon",
    gender: "male",
    register: "Breathy · Soft",
    character: "Mahina at may hinga para sa intimate narration at dramatic reads",
    sampleLine:
      "This is Enceladus. Soft, close-mic texture for quiet storytelling.",
    filipinoSampleLine:
      "Ako si Alon. Mahinahon at malapit ang tunog para sa mga personal na liham.",
  },
  {
    id: "Algenib",
    name: "Algenib",
    pinoyAlias: "Kidlat",
    gender: "male",
    register: "Gravelly · Textured",
    character: "Magaspang at maangas para sa movie trailers at action promos",
    sampleLine:
      "I'm Algenib. Gritty vocal texture built for bold trailers and drama.",
    filipinoSampleLine:
      "Ako si Kidlat. Mabigat at maangas na boses para sa trailer at aksyon.",
  },
  {
    id: "Rasalgethi",
    name: "Rasalgethi",
    pinoyAlias: "Andres",
    gender: "male",
    register: "Informative · Measured",
    character: "Maayos at mapanuri para sa ulat, kasaysayan, at lecture",
    sampleLine:
      "This is Rasalgethi. Measured, analytical pacing for clear reporting.",
    filipinoSampleLine:
      "Magandang araw. Ako si Andres, handang maghatid ng detalyadong ulat at kasaysayan.",
  },
  {
    id: "Alnilam",
    name: "Alnilam",
    pinoyAlias: "Dante",
    gender: "male",
    register: "Firm · Direct",
    character: "Seryoso at diretso para sa corporate training at paalala",
    sampleLine:
      "I'm Alnilam. Direct, confident delivery for briefings and instruction.",
    filipinoSampleLine:
      "Ako si Dante. Diretso at malinaw na pananalita para sa mga instruksyon.",
  },
  {
    id: "Schedar",
    name: "Schedar",
    pinoyAlias: "Tomas",
    gender: "male",
    register: "Even · Balanced",
    character: "Pantay at kalmado para sa mahabang pagbabasa ng artikulo",
    sampleLine:
      "Hello, I'm Schedar. Even, neutral balance for effortless long reads.",
    filipinoSampleLine:
      "Kumusta, ako si Tomas. Pantay at hindi nakakasawa para sa mahabang artikulo.",
  },
  {
    id: "Pulcherrima",
    name: "Pulcherrima",
    pinoyAlias: "Paolo",
    gender: "male",
    register: "Forward · Expressive",
    character: "Buhay at malapit sa mikropono para sa commentary at reviews",
    sampleLine:
      "Hey, I'm Pulcherrima. Forward presence built for energetic commentary.",
    filipinoSampleLine:
      "Uy! Ako si Paolo, malinaw at buhay na buhay para sa mga review at komentaryo.",
  },
  {
    id: "Achird",
    name: "Achird",
    pinoyAlias: "Carlo",
    gender: "male",
    register: "Friendly · Approachable",
    character: "Magiliw at madaling kausap para sa onboarding at customer guide",
    sampleLine:
      "Hi there! I'm Achird, friendly and clear whenever you need a guide.",
    filipinoSampleLine:
      "Magandang araw! Ako si Carlo, masayang tutulong at magpapaliwanag sa'yo.",
  },
  {
    id: "Zubenelgenubi",
    name: "Zubenelgenubi",
    pinoyAlias: "Mikoy",
    gender: "male",
    register: "Casual · Laid-back",
    character: "Barkada vibe at kaswal para sa Taglish kwentuhan at gaming",
    sampleLine:
      "Yo, I'm Zubenelgenubi. Chill, everyday delivery with natural rhythm.",
    filipinoSampleLine:
      "Uy pre, kamusta! Ako si Mikoy, pang-tambayan at natural na Taglish usapan.",
  },
  {
    id: "Sadachbia",
    name: "Sadachbia",
    pinoyAlias: "Enzo",
    gender: "male",
    register: "Lively · Energetic",
    character: "Mabilis at punong-puno ng hype para sa events at sports",
    sampleLine:
      "Welcome everybody! I'm Sadachbia, bringing live energy to the mic.",
    filipinoSampleLine:
      "Magandang gabi mga kaibigan! Ako si Enzo, handa nang magpasigla ng entablado!",
  },
  {
    id: "Sadaltager",
    name: "Sadaltager",
    pinoyAlias: "Ramon",
    gender: "male",
    register: "Knowledgeable · Steady",
    character: "Matalino at mapagkakatiwalaan para sa negosyo at talakayan",
    sampleLine:
      "Hello, I'm Sadaltager. Informed, articulate tone for deep discussions.",
    filipinoSampleLine:
      "Magandang araw. Ako si Ramon, para sa malalim at maayos na talakayan.",
  },
];

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: "fil-PH", label: "Filipino / Tagalog (Philippines)" },
  { code: "tl-PH", label: "Tagalog (Regional)" },
  { code: "en-PH", label: "English / Taglish (Philippines)" },
  { code: "en-US", label: "English (US)" },
  { code: "en-GB", label: "English (UK)" },
  { code: "es-ES", label: "Spanish (Spain)" },
  { code: "fr-FR", label: "French (France)" },
  { code: "de-DE", label: "German (Germany)" },
  { code: "it-IT", label: "Italian (Italy)" },
  { code: "pt-BR", label: "Portuguese (Brazil)" },
  { code: "ja-JP", label: "Japanese" },
  { code: "ko-KR", label: "Korean" },
  { code: "hi-IN", label: "Hindi" },
  { code: "zh-CN", label: "Mandarin Chinese" },
];

export const STYLE_SUGGESTIONS: string[] = [
  "Malinaw, propesyonal na tagapagbalita sa radyo",
  "Masigla, natural na Pinoy podcast host",
  "Mainit, mahinahon na tagapagsalaysay ng kwento",
  "Banayad at kalmadong gabay",
  "Natural na Taglish conversational",
];

export const SINGLE_SAMPLE_PROMPTS: SamplePrompt[] = [
  {
    id: "balita",
    label: "Balitang Radyo",
    voice: "Kore",
    language: "fil-PH",
    style: "Malinaw, propesyonal na tagapagbalita sa radyo",
    text: "Magandang umaga, Pilipinas! Ayon sa pinakahuling ulat ng panahon, inaasahan ang maaliwalas na kalangitan sa malaking bahagi ng Luzon ngayong araw, habang may mahinang pag-ulan naman sa ilang bahagi ng Visayas pagsapit ng hapon.",
  },
  {
    id: "kwento",
    label: "Kwentong Bayan",
    voice: "Aoede",
    language: "fil-PH",
    style: "Mainit, mahinahon na tagapagsalaysay ng kwento",
    text: "Sa isang tahimik na baybayin sa Batangas, maaga pa lang ay gising na ang mga mangingisda. Habang sumisikat ang araw sa likod ng bundok, amoy na ang bagong lutong kape at mainit na pandesal sa bawat bahay.",
  },
  {
    id: "taglish",
    label: "Pinoy Vlog / Taglish",
    voice: "Leda",
    language: "fil-PH",
    style: "Masigla, natural na Pinoy podcast host",
    text: "Uy, kumusta mga kaibigan! Welcome back sa ating studio session. Alam niyo ba na puwede na tayong gumawa ng super natural na Tagalog at Taglish voice-over na parang kausap mo lang ang barkada?",
  },
  {
    id: "pahinga",
    label: "Kalmadong Gabay",
    voice: "Achernar",
    language: "fil-PH",
    style: "Banayad at kalmadong gabay",
    text: "Huminga nang malalim, at dahan-dahang ilabas ang pagod ng buong araw. Bigyan ang sarili ng ilang sandali para magpahinga at makinig sa katahimikan.",
  },
  {
    id: "english",
    label: "English Briefing",
    voice: "Kore",
    language: "en-US",
    style: "Clear, professional news anchor",
    text: "Good morning. Overnight telemetry from the orbital weather array confirms a sharp shift in Pacific jet stream currents, bringing cooler coastal air and clearer skies through Friday.",
  },
];

export const EXPRESSIVE_TAGS: Array<{ tag: string; label: string }> = [
  { tag: "<breath>", label: "Breath" },
  { tag: "<laugh>", label: "Laugh" },
  { tag: "<gasp>", label: "Gasp" },
  { tag: "|yeah|", label: "Yeah cue" },
  { tag: "|mhm|", label: "Mhm cue" },
];

export const DEFAULT_DIALOGUE_SPEAKERS: DialogueSpeaker[] = [
  {
    id: "spk-1",
    speaker: "Marco",
    voice: "Puck",
    style: "Masigla, natural na Pinoy podcast host, Filipino Tagalog accent",
  },
  {
    id: "spk-2",
    speaker: "Maya",
    voice: "Aoede",
    style: "Palakaibigan at mainit na co-host, natural Manila Tagalog",
  },
];

export const DEFAULT_DIALOGUE_TURNS: DialogueTurn[] = [
  {
    id: "turn-1",
    speakerId: "spk-1",
    text: "Uy Maya, kamusta? <breath> Grabe, ang ganda pala ng tunog kapag natural na Tagalog ang binabasa ng studio na ito!",
  },
  {
    id: "turn-2",
    speakerId: "spk-2",
    text: "Totoo, |yeah| para talagang nagkukwentuhan lang tayo sa tambayan. Hindi siya matigas pakinggan!",
  },
  {
    id: "turn-3",
    speakerId: "spk-1",
    text: "<laugh> Oo nga eh, sakto pati yung bagsak ng boses at paghinga sa bawat linya.",
  },
];
