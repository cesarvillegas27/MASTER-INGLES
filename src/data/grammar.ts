import type { CefrLevel } from '../types';

export interface GrammarExample {
  type: 'Afirmativa' | 'Negativa' | 'Pregunta';
  en: string;
  pron: string;
  es: string;
}

export interface GrammarQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanationEs: string;
}

export interface GrammarTopic {
  id: string;
  title: string;
  titleEs: string;
  level: CefrLevel;
  explanationEs: string;
  structure: string;
  formula: string;
  examples: GrammarExample[];
  quiz: GrammarQuestion[];
}

export const GRAMMAR_TOPICS: GrammarTopic[] = [
  {
    id: 'present-simple',
    title: 'Present Simple',
    titleEs: 'Presente Simple',
    level: 'A1',
    explanationEs:
      'Se usa para rutinas diarias, hechos generales, hábitos y verdades permanentes. En tercera persona singular (he, she, it) el verbo agrega -s o -es.',
    structure: 'Afirmativa: Sujeto + verbo base (+ s/es en he/she/it) · Negativa: Sujeto + do/does not + verbo base',
    formula: 'S + V(s/es) + C  |  Do/Does + S + V + C?',
    examples: [
      { type: 'Afirmativa', en: 'She studies English every morning.', pron: 'shi STÁ-dis ÍNG-lish ÉV-ri MÓR-ning', es: 'Ella estudia inglés todas las mañanas.' },
      { type: 'Negativa', en: 'They do not work on Sundays.', pron: 'déi du not uérk on SÁN-deis', es: 'Ellos no trabajan los domingos.' },
      { type: 'Pregunta', en: 'Does he live near the university?', pron: 'das ji liv níer da iu-ni-VÉR-si-ti', es: '¿Él vive cerca de la universidad?' },
    ],
    quiz: [
      {
        prompt: 'Completa: "My brother _____ coffee every morning."',
        options: ['drink', 'drinks', 'drinking', 'drank'],
        correctIndex: 1,
        explanationEs: '"My brother" equivale a "he" (tercera persona singular), por eso el verbo lleva -s: drinks.',
      },
      {
        prompt: 'Elige la forma negativa correcta para "She likes math":',
        options: ['She not likes math.', 'She don’t like math.', 'She doesn’t like math.', 'She doesn’t likes math.'],
        correctIndex: 2,
        explanationEs: 'Con she se usa el auxiliar doesn’t y el verbo vuelve a su forma base (like, sin -s).',
      },
    ],
  },
  {
    id: 'present-continuous',
    title: 'Present Continuous',
    titleEs: 'Presente Continuo',
    level: 'A1',
    explanationEs:
      'Describe acciones que están ocurriendo exactamente ahora o proyectos temporales actuales. Se forma con el verbo to be en presente + gerundio (-ing).',
    structure: 'Sujeto + am / is / are + verbo-ing',
    formula: 'S + am/is/are + V-ing + C',
    examples: [
      { type: 'Afirmativa', en: 'I am reading my university notes right now.', pron: 'ái am RÍI-ding mai iu-ni-VÉR-si-ti nóuts ráit náu', es: 'Estoy leyendo mis apuntes universitarios ahora mismo.' },
      { type: 'Negativa', en: 'He is not sleeping at the moment.', pron: 'ji is not SLÍI-ping at da MÓU-ment', es: 'Él no está durmiendo en este momento.' },
      { type: 'Pregunta', en: 'Are you practicing pronunciation today?', pron: 'ar iú PRÁK-ti-sing pro-nan-si-ÉI-shon tu-DÉI', es: '¿Estás practicando pronunciación hoy?' },
    ],
    quiz: [
      {
        prompt: 'Completa: "Listen! The professor _____ right now."',
        options: ['speaks', 'is speaking', 'speak', 'spoke'],
        correctIndex: 1,
        explanationEs: 'La expresión "right now" indica una acción en progreso en este instante: is speaking.',
      },
      {
        prompt: 'Completa: "We _____ studying for the final exam."',
        options: ['am', 'is', 'are', 'do'],
        correctIndex: 2,
        explanationEs: 'Para el sujeto "we" corresponde la forma "are" del verbo to be.',
      },
    ],
  },
  {
    id: 'past-simple',
    title: 'Past Simple',
    titleEs: 'Pasado Simple',
    level: 'A2',
    explanationEs:
      'Expresa acciones completas que ocurrieron en un tiempo terminado del pasado (yesterday, last week, in 2024). Los verbos regulares agregan -ed y los irregulares cambian de forma.',
    structure: 'Afirmativa: S + V en pasado · Negativa: S + did not + verbo base · Pregunta: Did + S + verbo base',
    formula: 'S + V2 + C  |  Did + S + V1 + C?',
    examples: [
      { type: 'Afirmativa', en: 'We went to the library yesterday.', pron: 'uí uént tu da LÁI-bre-ri IÉS-ter-dei', es: 'Fuimos a la biblioteca ayer.' },
      { type: 'Negativa', en: 'I did not understand the question.', pron: 'ái did not an-der-STÁND da KUÉS-chon', es: 'No entendí la pregunta.' },
      { type: 'Pregunta', en: 'Did she finish her homework on time?', pron: 'did shi FÍ-nish jer JÓUM-uork on táim', es: '¿Ella terminó su tarea a tiempo?' },
    ],
    quiz: [
      {
        prompt: 'Completa: "Yesterday I _____ a very interesting book."',
        options: ['buy', 'bought', 'buyed', 'buying'],
        correctIndex: 1,
        explanationEs: '"Buy" es irregular; su pasado simple es "bought".',
      },
      {
        prompt: 'Completa la negación: "They didn’t _____ to class."',
        options: ['went', 'going', 'go', 'goes'],
        correctIndex: 2,
        explanationEs: 'Cuando usamos "didn’t", el verbo principal siempre va en forma base (go).',
      },
    ],
  },
  {
    id: 'past-continuous',
    title: 'Past Continuous',
    titleEs: 'Pasado Continuo',
    level: 'A2',
    explanationEs:
      'Describe una acción que estaba en progreso en un momento del pasado, muchas veces interrumpida por otra acción en Past Simple.',
    structure: 'Sujeto + was / were + verbo-ing',
    formula: 'S + was/were + V-ing + C',
    examples: [
      { type: 'Afirmativa', en: 'I was studying when you called me.', pron: 'ái uós STÁ-di-ing uén iú kold mi', es: 'Yo estaba estudiando cuando me llamaste.' },
      { type: 'Negativa', en: 'They were not paying attention.', pron: 'déi uér not PÉI-ing a-TÉN-shon', es: 'Ellos no estaban prestando atención.' },
      { type: 'Pregunta', en: 'What were you doing at 8 p.m.?', pron: 'uát uér iú DÚ-ing at éit pi em', es: '¿Qué estabas haciendo a las 8 p.m.?' },
    ],
    quiz: [
      {
        prompt: 'Completa: "She _____ writing notes when the teacher arrived."',
        options: ['were', 'was', 'is', 'did'],
        correctIndex: 1,
        explanationEs: 'Con "she" en pasado continuo se utiliza "was" + gerundio.',
      },
    ],
  },
  {
    id: 'present-perfect',
    title: 'Present Perfect',
    titleEs: 'Presente Perfecto',
    level: 'B1',
    explanationEs:
      'Conecta el pasado con el presente: experiencias de vida sin fecha exacta, acciones recientes o acciones que empezaron en el pasado y siguen vigentes.',
    structure: 'Sujeto + have / has + participio pasado (V3)',
    formula: 'S + have/has + V3 + C',
    examples: [
      { type: 'Afirmativa', en: 'I have learned fifty new verbs this month.', pron: 'ái jav lérnd FÍF-ti niú verbs dis monz', es: 'He aprendido cincuenta verbos nuevos este mes.' },
      { type: 'Negativa', en: 'She has not visited London yet.', pron: 'shi jas not VÍ-si-tid LÓN-don iét', es: 'Ella aún no ha visitado Londres.' },
      { type: 'Pregunta', en: 'Have you ever spoken English with a native speaker?', pron: 'jav iú É-ver SPÓU-ken ÍNG-lish uíz a NÉI-tiv SPÍI-ker', es: '¿Alguna vez has hablado inglés con un hablante nativo?' },
    ],
    quiz: [
      {
        prompt: 'Completa: "He _____ already _____ the essay."',
        options: ['has / wrote', 'have / written', 'has / written', 'is / written'],
        correctIndex: 2,
        explanationEs: 'Con "he" usamos "has" y el participio pasado de write, que es "written".',
      },
    ],
  },
  {
    id: 'past-perfect',
    title: 'Past Perfect',
    titleEs: 'Pasado Perfecto',
    level: 'B1',
    explanationEs:
      'Indica una acción que ocurrió ANTES que otra acción del pasado. Es el "pasado del pasado".',
    structure: 'Sujeto + had + participio pasado (V3)',
    formula: 'S + had + V3 + C',
    examples: [
      { type: 'Afirmativa', en: 'By the time class started, I had reviewed the vocabulary.', pron: 'bái da táim klas STÁR-tid, ái jad ri-VIÚD da vo-KÁ-biu-le-ri', es: 'Para cuando empezó la clase, yo ya había repasado el vocabulario.' },
      { type: 'Negativa', en: 'We had not seen that grammar rule before.', pron: 'uí jad not síin dat GRÁ-mar rul bi-FÓR', es: 'No habíamos visto esa regla gramatical antes.' },
      { type: 'Pregunta', en: 'Had you studied English before university?', pron: 'jad iú STÁ-did ÍNG-lish bi-FÓR iu-ni-VÉR-si-ti', es: '¿Habías estudiado inglés antes de la universidad?' },
    ],
    quiz: [
      {
        prompt: 'Completa: "She failed because she _____ studied enough."',
        options: ['hasn’t', 'hadn’t', 'wasn’t', 'didn’t'],
        correctIndex: 1,
        explanationEs: 'El no estudiar ocurrió antes de desaprobar: pasado perfecto negativo "hadn’t".',
      },
    ],
  },
  {
    id: 'future-simple',
    title: 'Future Simple (will)',
    titleEs: 'Futuro Simple con Will',
    level: 'A2',
    explanationEs:
      'Se usa para decisiones espontáneas en el momento de hablar, promesas, ofrecimientos y predicciones generales.',
    structure: 'Sujeto + will + verbo base (negación: will not / won’t)',
    formula: 'S + will + V1 + C  |  Will + S + V1?',
    examples: [
      { type: 'Afirmativa', en: 'I will help you with the translation.', pron: 'ái uíl jelp iú uíz da trans-LÉI-shon', es: 'Te ayudaré con la traducción.' },
      { type: 'Negativa', en: 'They will not forget this lesson.', pron: 'déi uíl not for-GUÉT dis LÉ-son', es: 'Ellos no olvidarán esta lección.' },
      { type: 'Pregunta', en: 'Will you practice with me tomorrow?', pron: 'uíl iú PRÁK-tis uíz mi tu-MÓ-rou', es: '¿Practicarás conmigo mañana?' },
    ],
    quiz: [
      {
        prompt: 'Completa: "Don’t worry, I _____ call you tonight."',
        options: ['am', 'will', 'going to', 'did'],
        correctIndex: 1,
        explanationEs: 'Es una promesa/decisión en el momento: "I will call you".',
      },
    ],
  },
  {
    id: 'going-to',
    title: 'Going to',
    titleEs: 'Futuro con Going to',
    level: 'A2',
    explanationEs:
      'Expresa planes ya decididos antes de hablar o predicciones basadas en evidencia visible.',
    structure: 'Sujeto + am / is / are + going to + verbo base',
    formula: 'S + am/is/are + going to + V1',
    examples: [
      { type: 'Afirmativa', en: 'I am going to review twenty words tonight.', pron: 'ái am GÓU-ing tu ri-VIÚ TUÉN-ti uérds tu-NÁIT', es: 'Voy a repasar veinte palabras esta noche.' },
      { type: 'Negativa', en: 'She is not going to miss the exam.', pron: 'shi is not GÓU-ing tu mis da ik-SÁM', es: 'Ella no va a faltar al examen.' },
      { type: 'Pregunta', en: 'Are we going to practice speaking today?', pron: 'ar uí GÓU-ing tu PRÁK-tis SPÍI-king tu-DÉI', es: '¿Vamos a practicar conversación hoy?' },
    ],
    quiz: [
      {
        prompt: 'Completa: "Look at those dark clouds! It _____ rain."',
        options: ['will', 'is going to', 'are going to', 'goes to'],
        correctIndex: 1,
        explanationEs: 'Hay evidencia clara en el cielo (nubes oscuras), por eso usamos "is going to".',
      },
    ],
  },
  {
    id: 'future-continuous',
    title: 'Future Continuous',
    titleEs: 'Futuro Continuo',
    level: 'B1',
    explanationEs:
      'Describe una acción que estará en desarrollo en un momento específico del futuro.',
    structure: 'Sujeto + will be + verbo-ing',
    formula: 'S + will be + V-ing + C',
    examples: [
      { type: 'Afirmativa', en: 'This time next year, I will be speaking fluently.', pron: 'dis táim nekst íer, ái uíl bi SPÍI-king FLÚ-ent-li', es: 'El próximo año a estas alturas estaré hablando con fluidez.' },
      { type: 'Negativa', en: 'I will not be working at 10 p.m.', pron: 'ái uíl not bi UÉR-king at ten pi em', es: 'No estaré trabajando a las 10 p.m.' },
      { type: 'Pregunta', en: 'Will you be attending the morning lecture?', pron: 'uíl iú bi a-TÉN-ding da MÓR-ning LÉK-cher', es: '¿Estarás asistiendo a la clase de la mañana?' },
    ],
    quiz: [
      {
        prompt: 'Completa: "At 9 a.m. tomorrow, we _____ taking the English test."',
        options: ['will', 'will be', 'are be', 'were'],
        correctIndex: 1,
        explanationEs: 'Para futuro continuo usamos "will be" seguido del verbo en -ing.',
      },
    ],
  },
  {
    id: 'modal-verbs',
    title: 'Modal Verbs',
    titleEs: 'Verbos Modales',
    level: 'B1',
    explanationEs:
      'Los modales (can, could, should, must, may, might, would) expresan habilidad, permiso, consejo, obligación o posibilidad. No llevan -s en tercera persona y van seguidos del verbo base sin "to".',
    structure: 'Sujeto + modal + verbo base',
    formula: 'S + Modal + V1 + C',
    examples: [
      { type: 'Afirmativa', en: 'You should practice ten minutes every day.', pron: 'iú shud PRÁK-tis ten MÍ-nits ÉV-ri déi', es: 'Deberías practicar diez minutos todos los días.' },
      { type: 'Negativa', en: 'Students must not use phones during the exam.', pron: 'STIÚ-dents mast not iús fóuns DIÚ-ring da ik-SÁM', es: 'Los estudiantes no deben usar teléfonos durante el examen.' },
      { type: 'Pregunta', en: 'Could you speak a bit slower, please?', pron: 'kud iú spiik a bit SLÓU-er plíis', es: '¿Podrías hablar un poco más despacio, por favor?' },
    ],
    quiz: [
      {
        prompt: 'Elige la opción gramaticalmente correcta:',
        options: ['She cans swim fast.', 'She can to swim fast.', 'She can swim fast.', 'She can swimming fast.'],
        correctIndex: 2,
        explanationEs: 'Los modales nunca llevan -s ni "to": She can swim fast.',
      },
    ],
  },
  {
    id: 'passive-voice',
    title: 'Passive Voice',
    titleEs: 'Voz Pasiva',
    level: 'B2',
    explanationEs:
      'Enfatiza la acción o el objeto que recibe la acción, en lugar de quién la realiza. Muy común en textos académicos y científicos.',
    structure: 'Sujeto receptor + verbo to be (en el tiempo requerido) + participio pasado (V3)',
    formula: 'S + be + V3 (+ by agente)',
    examples: [
      { type: 'Afirmativa', en: 'English is spoken in many countries.', pron: 'ÍNG-lish is SPÓU-ken in MÉ-ni KÁN-tris', es: 'El inglés se habla en muchos países.' },
      { type: 'Negativa', en: 'The notes were not uploaded yesterday.', pron: 'da nóuts uér not ap-LÓU-did IÉS-ter-dei', es: 'Los apuntes no fueron subidos ayer.' },
      { type: 'Pregunta', en: 'Was this exercise corrected by the teacher?', pron: 'uós dis ÉK-ser-sais ko-RÉK-tid bái da TÍI-cher', es: '¿Este ejercicio fue corregido por el profesor?' },
    ],
    quiz: [
      {
        prompt: 'Completa en voz pasiva: "This paper _____ written in 2024."',
        options: ['is', 'was', 'has', 'did'],
        correctIndex: 1,
        explanationEs: 'Al ser un evento específico de 2024 en voz pasiva singular, corresponde "was written".',
      },
    ],
  },
  {
    id: 'conditionals',
    title: 'Conditional Sentences',
    titleEs: 'Oraciones Condicionales',
    level: 'B2',
    explanationEs:
      'Relacionan una condición (If...) con un resultado. Zero (verdades generales), First (futuro probable), Second (hipótesis presente) y Third (hipótesis pasada).',
    structure: '1st: If + Present Simple, will + V1 · 2nd: If + Past Simple, would + V1',
    formula: 'If + condición, resultado',
    examples: [
      { type: 'Afirmativa', en: 'If you study consistently, you will improve quickly.', pron: 'if iú STÁ-di kon-SÍS-tent-li, iú uíl im-PRÚV KUÍK-li', es: 'Si estudias con constancia, mejorarás rápido.' },
      { type: 'Negativa', en: 'If I did not practice, I would forget the words.', pron: 'if ái did not PRÁK-tis, ái uud for-GUÉT da uérds', es: 'Si no practicara, olvidaría las palabras.' },
      { type: 'Pregunta', en: 'What would you do if you lived in London?', pron: 'uát uud iú du if iú lívd in LÓN-don', es: '¿Qué harías si vivieras en Londres?' },
    ],
    quiz: [
      {
        prompt: 'Completa (Second Conditional): "If I had more time, I _____ read more books."',
        options: ['will', 'would', 'can', 'am'],
        correctIndex: 1,
        explanationEs: 'En el segundo condicional (If + pasado simple), la cláusula principal usa "would" + verbo base.',
      },
    ],
  },
  {
    id: 'questions-negatives',
    title: 'Questions and Negatives',
    titleEs: 'Preguntas y Negaciones',
    level: 'A1',
    explanationEs:
      'En inglés casi todos los verbos necesitan un auxiliar (do, does, did, be, have, will, can) para formar preguntas y negaciones. El verbo to be y los modales no usan do/does/did.',
    structure: 'Palabra Wh- + Auxiliar + Sujeto + Verbo principal',
    formula: '(Wh-) + Aux + S + V + C?',
    examples: [
      { type: 'Afirmativa', en: 'Why did you choose that answer?', pron: 'uái did iú chus dat ÁN-ser', es: '¿Por qué elegiste esa respuesta?' },
      { type: 'Negativa', en: 'She does not know the meaning yet.', pron: 'shi das not nóu da MÍI-ning iét', es: 'Ella todavía no sabe el significado.' },
      { type: 'Pregunta', en: 'Where are you studying this semester?', pron: 'uér ar iú STÁ-di-ing dis se-MÉS-ter', es: '¿Dónde estás estudiando este ciclo?' },
    ],
    quiz: [
      {
        prompt: 'Elige la pregunta correctamente armada:',
        options: ['Where you live?', 'Where do you live?', 'Where does you live?', 'Where are you live?'],
        correctIndex: 1,
        explanationEs: 'Con el verbo "live" en presente y sujeto "you" se requiere el auxiliar "do": Where do you live?',
      },
    ],
  },
];

for (const topic of GRAMMAR_TOPICS) {
  for (const ex of topic.examples) {
    ex.pron = ex.pron.toLowerCase();
  }
}
