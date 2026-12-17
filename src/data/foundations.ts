export interface FoundationItem {
  en: string;
  pron: string;
  es: string;
  say?: string;
}

export interface FoundationGroup {
  title: string;
  mode?: 'dialogue';
  items: FoundationItem[];
}

export interface FoundationSection {
  id: string;
  title: string;
  note: string;
  groups: FoundationGroup[];
}

const parseItems = (raw: string[]): FoundationItem[] =>
  raw.map((s) => {
    const [en, pron, es, say] = s.split('|');
    return { en, pron: (pron || '').toLowerCase(), es, say };
  });

const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const LP = 'éi,bi,si,di,i,ef,yi,éich,ái,yéi,kéi,el,em,en,óu,pi,kiú,ar,es,ti,iú,vi,dábol iú,eks,uái,zi'.split(',');
const LE = 'apple,ball,cat,dog,egg,fish,game,house,ice,juice,key,lemon,milk,name,orange,pen,queen,red,sun,tea,umbrella,voice,water,box,yes,zero'.split(',');
const LS = 'ay,bee,see,dee,ee,eff,gee,aitch,eye,jay,kay,el,em,en,oh,pee,cue,are,ess,tee,you,vee,double you,ex,why,zee'.split(',');
const abcItems: FoundationItem[] = L.map((c, i) => ({
  en: c,
  pron: LP[i].toLowerCase(),
  es: `ej.: ${LE[i]}`,
  say: LS[i],
}));

const O = 'uán,tu,zrii,for,fáiv,siks,séven,éit,náin'.split(',');
const OW = 'one,two,three,four,five,six,seven,eight,nine'.split(',');
const TE = 'ten|ten,eleven|ilében,twelve|tuélv,thirteen|zertíin,fourteen|fortíin,fifteen|fiftíin,sixteen|sikstíin,seventeen|seventíin,eighteen|eitíin,nineteen|naintíin'.split(',');
const TW = 'twenty|tuénti,thirty|zérti,forty|fórti,fifty|fífti,sixty|síksti,seventy|séventi,eighty|éiti,ninety|náinti'.split(',');

const numGroup0to10: FoundationItem[] = [
  { en: 'zero', pron: 'síro', es: '0' },
  ...OW.map((w, i) => ({ en: w, pron: O[i], es: String(i + 1) })),
  { en: 'ten', pron: 'ten', es: '10' },
];
const numGroup11to19: FoundationItem[] = TE.slice(1).map((x, i) => {
  const [w, p] = x.split('|');
  return { en: w, pron: p, es: String(11 + i) };
});
const numberGroups: FoundationGroup[] = [
  { title: '0 al 10', items: numGroup0to10 },
  { title: '11 al 19', items: numGroup11to19 },
];
TW.forEach((x, k) => {
  const [w, p] = x.split('|');
  const b = (k + 2) * 10;
  const items: FoundationItem[] = [{ en: w, pron: p, es: String(b) }];
  OW.forEach((o, i) => {
    items.push({ en: `${w}-${o}`, pron: `${p} ${O[i]}`, es: String(b + i + 1) });
  });
  numberGroups.push({ title: `${b} al ${b + 9}`, items });
});
numberGroups.push({
  title: '100',
  items: [{ en: 'one hundred', pron: 'uán jón-dred', es: '100' }],
});

export const FOUNDATION_SECTIONS: FoundationSection[] = [
  {
    id: 'saludos',
    title: 'Saludos',
    note: 'Toca cualquier tarjeta para escuchar la pronunciación nativa. La guía verde muestra cómo leerla aproximadamente en español.',
    groups: [
      {
        title: 'Saludar',
        items: parseItems([
          'Hello|je-LÓU|Hola',
          'Hi|jái|Hola (informal)',
          'Good morning|gud MÓR-nin|Buenos días',
          'Good afternoon|gud af-ter-NÚN|Buenas tardes',
          'Good evening|gud ÍV-nin|Buenas noches (al llegar)',
          'Good night|gud náit|Buenas noches (al despedirse)',
        ]),
      },
      {
        title: 'Preguntar cómo estás',
        items: parseItems([
          'How are you?|jáu ar iú|¿Cómo estás?',
          'I’m fine, thank you.|áim fáin, zenk iú|Estoy bien, gracias.',
          'I’m great!|áim gréit|¡Estoy genial!',
          'Not bad.|not bad|No está mal.',
          'And you?|and iú|¿Y tú?',
        ]),
      },
      {
        title: 'Despedirse',
        items: parseItems([
          'Goodbye|gud-BÁI|Adiós',
          'Bye|bái|Chao',
          'See you later.|sí iú LÉI-ter|Hasta luego.',
          'See you tomorrow.|sí iú tu-MÓ-rou|Hasta mañana.',
          'Take care.|téik ker|Cuídate.',
        ]),
      },
      {
        title: 'Cortesía',
        items: parseItems([
          'Please|plíis|Por favor',
          'Thank you|zenk iú|Gracias',
          'You’re welcome.|iór UÉL-com|De nada.',
          'Sorry|SÓ-ri|Lo siento',
          'Excuse me|ik-SKIÚS mi|Disculpa / Con permiso',
          'Nice to meet you.|náis tu mít iú|Mucho gusto.',
        ]),
      },
    ],
  },
  {
    id: 'pronunciacion',
    title: 'Pronunciación y Alfabeto',
    note: 'El inglés no se lee como se escribe. Primero escucha, luego repite en voz alta. Activa el modo Lento si necesitas más claridad.',
    groups: [
      { title: 'Alfabeto (deletrear)', items: abcItems },
      {
        title: 'Sonidos difíciles para hispanohablantes',
        items: parseItems([
          'think|zink|th sorda: lengua entre los dientes',
          'this|dis|th sonora: la lengua vibra',
          'she|shi|sh: como pedir silencio, shhh',
          'cheese|chiis|ch: como en «chico»',
          'job|yob|j: una «y» fuerte',
          'house|jáus|h: soplo suave desde la garganta',
          'very|VÉ-ri|v: dientes superiores sobre el labio inferior',
          'water|UÓ-ter|w: como una «u» rápida',
          'ship, sheep|ship, shiip|i corta frente a i larga',
        ]),
      },
      {
        title: 'Se escribe distinto a como suena',
        items: parseItems([
          'know|nóu|la k no se pronuncia',
          'write|ráit|la w no se pronuncia',
          'listen|LÍ-sen|la t no se pronuncia',
          'Wednesday|UÉNS-dei|la d no se pronuncia',
          'island|ÁI-lend|la s no se pronuncia',
          'people|PÍI-pol|escritura irregular, sonido claro',
          'enough|i-NÓF|gh suena como f',
          'through|zru|gh no se pronuncia',
          'beautiful|BIÚ-ti-ful|tres sílabas marcadas',
          'friend|frend|la i no se pronuncia',
        ]),
      },
    ],
  },
  {
    id: 'familia',
    title: 'Familia',
    note: 'Mom y dad se usan a diario; mother y father son más formales.',
    groups: [
      {
        title: 'Miembros de la familia',
        items: parseItems([
          'family|FÁ-mi-li|familia',
          'mother, mom|MÁ-der, mom|madre, mamá',
          'father, dad|FÁ-der, dad|padre, papá',
          'parents|PÉ-rents|padres',
          'sister|SÍS-ter|hermana',
          'brother|BRÁ-der|hermano',
          'son|san|hijo',
          'daughter|DÓ-ter|hija',
          'grandmother|GRÁN-ma-der|abuela',
          'grandfather|GRÁND-fa-der|abuelo',
          'grandparents|GRÁND-pe-rents|abuelos',
          'aunt|ant|tía',
          'uncle|ÁN-kol|tío',
          'cousin|KÁ-sin|primo, prima',
          'nephew|NÉ-fiu|sobrino',
          'niece|niis|sobrina',
          'wife|uáif|esposa',
          'husband|JÁS-band|esposo',
          'baby|BÉI-bi|bebé',
          'friend|frend|amigo, amiga',
        ]),
      },
      {
        title: 'Frases de ejemplo',
        items: parseItems([
          'This is my mother.|dis is mai MÁ-der|Ella es mi mamá.',
          'I have two brothers.|ái jav tu BRÁ-ders|Tengo dos hermanos.',
          'Do you have any sisters?|du iú jav É-ni SÍS-ters|¿Tienes hermanas?',
          'I live with my family.|ái liv uíz mai FÁ-mi-li|Vivo con mi familia.',
          'He is my best friend.|ji is mai best frend|Él es mi mejor amigo.',
        ]),
      },
    ],
  },
  {
    id: 'numeros',
    title: 'Números (0 al 100)',
    note: 'Del 13 al 19 el acento va al final (zer-TÍIN); en las decenas, al inicio (ZÉR-ti). Del 21 al 99 se une con guion: twenty-one.',
    groups: numberGroups,
  },
  {
    id: 'preguntas',
    title: 'Preguntas',
    note: 'Las palabras de pregunta van al inicio de la oración: Where do you live?',
    groups: [
      {
        title: 'Palabras clave',
        items: parseItems([
          'What|uát|qué',
          'Where|uér|dónde',
          'When|uén|cuándo',
          'Who|ju|quién',
          'Whose|jus|de quién',
          'Why|uái|por qué',
          'Because|bi-KÓS|porque (para responder)',
          'Which|uích|cuál',
          'How|jáu|cómo',
          'How much|jáu mach|cuánto (precio / incontables)',
          'How many|jáu MÉ-ni|cuántos',
          'How old|jáu óuld|qué edad',
          'How long|jáu long|cuánto tiempo',
          'How often|jáu Ó-fen|con qué frecuencia',
          'What time|uát táim|a qué hora',
        ]),
      },
      {
        title: 'Preguntas listas para usar',
        items: parseItems([
          'What is your name?|uát is ior néim|¿Cuál es tu nombre?',
          'Where do you live?|uér du iú liv|¿Dónde vives?',
          'When is your birthday?|uén is ior BÉRTH-dei|¿Cuándo es tu cumpleaños?',
          'Who is that?|ju is dat|¿Quién es?',
          'Why are you late?|uái ar iú léit|¿Por qué llegas tarde?',
          'Which one do you want?|uích uán du iú uónt|¿Cuál quieres?',
          'How do you say this?|jáu du iú séi dis|¿Cómo se dice esto?',
          'What time is it?|uát táim is it|¿Qué hora es?',
          'Do you like it?|du iú láik it|¿Te gusta?',
          'Can you help me?|kan iú jelp mi|¿Puedes ayudarme?',
          'Is it far?|is it far|¿Está lejos?',
        ]),
      },
    ],
  },
  {
    id: 'pronombres',
    title: 'Pronombres y To Be',
    note: 'En inglés siempre se menciona el sujeto: I am, nunca am solo.',
    groups: [
      {
        title: 'Sujeto',
        items: parseItems([
          'I|ái|yo',
          'you|iú|tú, usted, ustedes',
          'he|ji|él',
          'she|shi|ella',
          'it|it|eso (cosas y animales)',
          'we|uí|nosotros',
          'they|déi|ellos, ellas',
        ]),
      },
      {
        title: 'Objeto',
        items: parseItems([
          'me|mi|me, a mí',
          'you|iú|te, a ti',
          'him|jim|lo, a él',
          'her|jer|la, a ella',
          'it|it|lo, la (cosas)',
          'us|as|nos',
          'them|dem|los, las',
        ]),
      },
      {
        title: 'Posesivos',
        items: parseItems([
          'my|mai|mi',
          'your|ior|tu, su',
          'his|jis|su (de él)',
          'her|jer|su (de ella)',
          'its|its|su (de cosa)',
          'our|ÁU-er|nuestro',
          'their|der|su (de ellos)',
        ]),
      },
      {
        title: 'Este, ese, aquí, allí',
        items: parseItems([
          'this|dis|este, esto',
          'that|dat|ese, aquel',
          'these|diis|estos',
          'those|dóus|esos, aquellos',
          'here|jíer|aquí',
          'there|der|allí',
        ]),
      },
      {
        title: 'Verbo to be (forma completa y corta)',
        items: parseItems([
          'I am / I’m|ái am / áim|yo soy, estoy',
          'you are / you’re|iú ar / iór|tú eres, estás',
          'he is / he’s|ji is / jis|él es, está',
          'she is / she’s|shi is / shis|ella es, está',
          'it is / it’s|it is / its|es, está (cosas)',
          'we are / we’re|uí ar / uíer|somos, estamos',
          'they are / they’re|déi ar / der|son, están',
        ]),
      },
    ],
  },
  {
    id: 'adjetivos',
    title: 'Adjetivos esenciales',
    note: 'Los adjetivos van antes del sustantivo y no cambian por género ni número: a big house, big houses.',
    groups: [
      {
        title: 'Tamaño, forma y edad',
        items: parseItems([
          'big|big|grande', 'small|smol|pequeño', 'huge|jiúch|enorme', 'tiny|TÁI-ni|diminuto',
          'tall|tol|alto', 'short|short|bajo, corto', 'long|long|largo', 'wide|uáid|ancho',
          'narrow|NÁ-rou|angosto', 'heavy|JÉ-vi|pesado', 'light|láit|ligero', 'old|óuld|viejo',
          'young|yong|joven', 'new|niú|nuevo', 'full|ful|lleno', 'empty|ÉMP-ti|vacío',
        ]),
      },
      {
        title: 'Calidad, sentimientos y personalidad',
        items: parseItems([
          'good|gud|bueno', 'bad|bad|malo', 'great|gréit|genial', 'easy|Í-si|fácil',
          'difficult|DÍ-fi-kolt|difícil', 'important|im-PÓR-tant|importante', 'useful|IÚS-ful|útil',
          'happy|JÁ-pi|feliz', 'sad|sad|triste', 'tired|TÁI-erd|cansado', 'ready|RÉ-di|listo',
          'kind|káind|amable', 'friendly|FRÉND-li|amistoso', 'honest|Ó-nest|honesto', 'smart|smart|inteligente',
          'hardworking|jard-UÉR-kin|trabajador', 'patient|PÉI-shent|paciente', 'confident|KÓN-fi-dent|seguro de sí',
        ]),
      },
      {
        title: 'Aspecto, clima, sabores y comparación',
        items: parseItems([
          'beautiful|BIÚ-ti-ful|hermoso', 'clean|kliin|limpio', 'fast|fast|rápido', 'slow|slóu|lento',
          'hot|jot|caliente', 'cold|kóuld|frío', 'sunny|SÁ-ni|soleado', 'rainy|RÉI-ni|lluvioso',
          'sweet|suiit|dulce', 'spicy|SPÁI-si|picante', 'delicious|di-LÍ-shes|delicioso',
          'interesting|ÍN-te-res-tin|interesante', 'necessary|NÉ-se-sa-ri|necesario',
          'bigger / the biggest|BÍ-ger / da BÍ-guest|más grande / el más grande',
          'better / the best|BÉ-ter / da best|mejor / el mejor',
        ]),
      },
    ],
  },
  {
    id: 'cosas',
    title: 'Cosas, Casa y Comida',
    note: 'Vocabulario cotidiano esencial de casa, universidad, ropa, comida y ciudad.',
    groups: [
      {
        title: 'En casa y objetos personales',
        items: parseItems([
          'house|jáus|casa', 'door|dor|puerta', 'window|UÍN-dou|ventana', 'table|TÉI-bol|mesa',
          'chair|cher|silla', 'bed|bed|cama', 'kitchen|KÍ-chen|cocina', 'bathroom|BÁTH-rum|baño',
          'phone|fóun|teléfono', 'computer|kom-PIÚ-ter|computadora', 'notebook|NÓUT-buk|cuaderno',
          'book|buk|libro', 'pen|pen|lapicero', 'wallet|UÓ-let|billetera', 'key|kii|llave',
        ]),
      },
      {
        title: 'Comida, ropa y ciudad',
        items: parseItems([
          'water|UÓ-ter|agua', 'bread|bred|pan', 'rice|ráis|arroz', 'chicken|CHÍ-kin|pollo',
          'coffee|KÓ-fi|café', 'shirt|shert|camisa', 'shoes|shuus|zapatos', 'jacket|YÁ-kit|chaqueta',
          'street|striit|calle', 'university|iu-ni-VÉR-si-ti|universidad', 'library|LÁI-bre-ri|biblioteca',
          'hospital|JÓS-pi-tal|hospital', 'office|Ó-fis|oficina',
        ]),
      },
    ],
  },
  {
    id: 'colores-animales-frutas',
    title: 'Colores, Animales y Frutas',
    note: 'Toca cualquier tarjeta para escucharla.',
    groups: [
      {
        title: 'Colores',
        items: parseItems([
          'red|red|rojo', 'blue|blu|azul', 'green|griin|verde', 'yellow|IÉ-lou|amarillo',
          'black|blak|negro', 'white|uáit|blanco', 'orange|Ó-rinch|naranja', 'purple|PÉR-pol|morado',
          'brown|bráun|marrón', 'gray|grei|gris', 'light blue|láit blu|celeste',
        ]),
      },
      {
        title: 'Animales',
        items: parseItems([
          'dog|dog|perro', 'cat|kat|gato', 'bird|berd|pájaro', 'fish|fish|pez',
          'horse|jors|caballo', 'cow|káu|vaca', 'lion|LÁI-on|león', 'elephant|É-le-fant|elefante',
          'butterfly|BÁ-ter-flai|mariposa', 'dolphin|DÓL-fin|delfín',
        ]),
      },
      {
        title: 'Frutas',
        items: parseItems([
          'apple|Á-pol|manzana', 'banana|ba-NÁ-na|plátano', 'strawberry|STRÓ-be-ri|fresa',
          'watermelon|UÓ-ter-me-lon|sandía', 'pineapple|PÁI-na-pol|piña', 'mango|MÁN-gou|mango',
          'avocado|a-vo-KÁ-dou|palta / aguacate', 'passion fruit|PÁ-shon frut|maracuyá',
        ]),
      },
    ],
  },
  {
    id: 'fechas-lugares',
    title: 'Fechas, Edades y Lugares',
    note: 'Los días y meses siempre llevan mayúscula inicial en inglés: Monday, March.',
    groups: [
      {
        title: 'Días y meses',
        items: parseItems([
          'Monday|MÓN-dei|lunes', 'Tuesday|TIÚS-dei|martes', 'Wednesday|UÉNS-dei|miércoles',
          'Thursday|ZÉRS-dei|jueves', 'Friday|FRÁI-dei|viernes', 'Saturday|SÁ-ter-dei|sábado', 'Sunday|SÓN-dei|domingo',
          'January|YÁ-niu-e-ri|enero', 'February|FÉ-bru-e-ri|febrero', 'March|march|marzo',
          'April|ÉI-pril|abril', 'May|mei|mayo', 'June|yun|junio', 'July|yu-LÁI|julio',
          'August|Ó-gost|agosto', 'September|sep-TÉM-ber|septiembre', 'October|ok-TÓU-ber|octubre',
          'November|no-VÉM-ber|noviembre', 'December|di-SÉM-ber|diciembre',
        ]),
      },
      {
        title: 'Posiciones y direcciones',
        items: parseItems([
          'in|in|en, dentro de', 'on|on|sobre, encima', 'at|at|en (lugar puntual)',
          'under|ÁN-der|debajo de', 'next to|nekst tu|al lado de', 'between|bi-TUÍIN|entre',
          'behind|bi-JÁIND|detrás de', 'in front of|in front ov|delante de',
          'turn left|tern left|gira a la izquierda', 'turn right|tern ráit|gira a la derecha',
          'go straight|góu stréit|sigue derecho',
        ]),
      },
    ],
  },
  {
    id: 'conversacion',
    title: 'Conversación Diaria',
    note: 'Memoriza estas frases completas para comunicarte desde el primer día.',
    groups: [
      {
        title: 'Primer encuentro',
        mode: 'dialogue',
        items: parseItems([
          'Hello! How are you?|je-LÓU! jáu ar iú|¡Hola! ¿Cómo estás?',
          'I’m fine, thank you. And you?|áim fáin, zenk iú. and iú|Estoy bien, gracias. ¿Y tú?',
          'I’m good. What’s your name?|áim gud. uáts ior néim|Estoy bien. ¿Cómo te llamas?',
          'My name is Ana. Nice to meet you.|mai néim is Á-na. náis tu mít iú|Me llamo Ana. Mucho gusto.',
          'Nice to meet you too. Where are you from?|náis tu mít iú tu. uér ar iú from|Igualmente. ¿De dónde eres?',
          'I’m from Peru. And you?|áim from Pe-RÚ. and iú|Soy de Perú. ¿Y tú?',
        ]),
      },
      {
        title: 'Cuando no entiendes',
        items: parseItems([
          'Can you repeat that, please?|kan iú ri-PÍIT dat plíis|¿Puedes repetir, por favor?',
          'Speak slowly, please.|spiik SLÓU-li plíis|Habla despacio, por favor.',
          'I don’t understand.|ái dóunt an-der-STÁND|No entiendo.',
          'What does this mean?|uát das dis miin|¿Qué significa esto?',
          'How do you spell that?|jáu du iú spel dat|¿Cómo se deletrea eso?',
        ]),
      },
    ],
  },
];
