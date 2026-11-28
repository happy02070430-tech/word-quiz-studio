export type WordLevel = 'elementary' | 'middle';

export type QuizMode = 'all' | 'elementary' | 'middle';

export type PlayStyle = 'normal' | 'speed' | 'survival';

export interface QuizQuestion {
  readonly id: number;
  readonly level: WordLevel;
  readonly word: string;
  readonly partOfSpeech: string;
  readonly options: readonly [string, string, string, string];
  readonly correctIndex: 0 | 1 | 2 | 3;
  readonly meaning: string;
  readonly explanation: string;
  readonly exampleEn: string;
  readonly exampleKo: string;
}

export const POINTS_PER_CORRECT = 10;

export const QUIZ_QUESTIONS: readonly QuizQuestion[] = [
  {
    id: 1,
    level: 'elementary',
    word: 'brave',
    partOfSpeech: '형용사',
    options: ['용감한', '조용한', '게으른', '친절한'],
    correctIndex: 0,
    meaning: '용감한',
    explanation: '무섭거나 어려운 상황에서도 두려워하지 않고 맞서는 모습을 뜻해요.',
    exampleEn: 'The brave puppy walked into the dark room.',
    exampleKo: '그 용감한 강아지는 어두운 방으로 걸어 들어갔어요.',
  },
  {
    id: 2,
    level: 'elementary',
    word: 'library',
    partOfSpeech: '명사',
    options: ['박물관', '도서관', '체육관', '우체국'],
    correctIndex: 1,
    meaning: '도서관',
    explanation: '책을 읽거나 빌릴 수 있는 곳이에요. 조용히 공부할 때도 자주 가요.',
    exampleEn: 'We study science together at the school library.',
    exampleKo: '우리는 학교 도서관에서 함께 과학을 공부해요.',
  },
  {
    id: 3,
    level: 'elementary',
    word: 'borrow',
    partOfSpeech: '동사',
    options: ['빌려주다', '잃어버리다', '빌리다', '고치다'],
    correctIndex: 2,
    meaning: '빌리다',
    explanation: '다른 사람의 물건이나 책을 잠깐 가져다 쓰고 나중에 돌려줄 때 쓰는 말이에요.',
    exampleEn: 'May I borrow your eraser for a minute?',
    exampleKo: '잠깐 동안 너의 지우개를 빌려도 될까?',
  },
  {
    id: 4,
    level: 'elementary',
    word: 'weather',
    partOfSpeech: '명사',
    options: ['계절', '온도', '구름', '날씨'],
    correctIndex: 3,
    meaning: '날씨',
    explanation: '비가 오거나 맑은 것처럼 하루하루 바뀌는 하늘과 공기의 상태를 말해요.',
    exampleEn: 'The weather is sunny and warm today.',
    exampleKo: '오늘 날씨는 맑고 따뜻해요.',
  },
  {
    id: 5,
    level: 'elementary',
    word: 'delicious',
    partOfSpeech: '형용사',
    options: ['맛있는', '신선한', '매운', '달콤한'],
    correctIndex: 0,
    meaning: '맛있는',
    explanation: '음식을 먹었을 때 기분이 좋을 만큼 아주 맛이 뛰어날 때 사용해요.',
    exampleEn: 'My grandmother makes delicious apple pie.',
    exampleKo: '할머니께서는 맛있는 사과 파이를 만드세요.',
  },
  {
    id: 6,
    level: 'elementary',
    word: 'practice',
    partOfSpeech: '동사',
    options: ['포기하다', '연습하다', '기다리다', '설명하다'],
    correctIndex: 1,
    meaning: '연습하다',
    explanation: '악기 연주나 영어 말하기를 잘하기 위해 여러 번 반복해서 해 보는 것이에요.',
    exampleEn: 'I practice the piano for thirty minutes every day.',
    exampleKo: '나는 매일 30분씩 피아노를 연습해요.',
  },
  {
    id: 7,
    level: 'elementary',
    word: 'favorite',
    partOfSpeech: '형용사',
    options: ['어려운', '오래된', '가장 좋아하는', '시끄러운'],
    correctIndex: 2,
    meaning: '가장 좋아하는',
    explanation: '여럿 중에서 마음에 가장 쏙 들고 제일 아끼는 것을 가리킬 때 써요.',
    exampleEn: 'Blue is my favorite color.',
    exampleKo: '파란색은 내가 가장 좋아하는 색이에요.',
  },
  {
    id: 8,
    level: 'elementary',
    word: 'excited',
    partOfSpeech: '형용사',
    options: ['지루한', '배고픈', '무서운', '신난'],
    correctIndex: 3,
    meaning: '신난',
    explanation: '소풍이나 생일 파티처럼 즐거운 일을 앞두고 들뜨고 기쁜 마음이에요.',
    exampleEn: 'The students are excited about the field trip.',
    exampleKo: '학생들은 현장 체험 학습 때문에 신이 나 있어요.',
  },
  {
    id: 9,
    level: 'elementary',
    word: 'helpful',
    partOfSpeech: '형용사',
    options: ['도움이 되는', '위험한', '비싼', '느린'],
    correctIndex: 0,
    meaning: '도움이 되는',
    explanation: '다른 사람의 일을 거들어 주거나 문제를 해결하는 데 보탬이 되는 뜻이에요.',
    exampleEn: 'Your advice was very helpful to me.',
    exampleKo: '너의 조언이 나에게 큰 도움이 되었어.',
  },
  {
    id: 10,
    level: 'elementary',
    word: 'bridge',
    partOfSpeech: '명사',
    options: ['지하철', '다리', '공원', '신호등'],
    correctIndex: 1,
    meaning: '다리',
    explanation: '강이나 도로 위를 안전하게 건널 수 있도록 이어 놓은 길이에요.',
    exampleEn: 'We crossed the long bridge over the river.',
    exampleKo: '우리는 강 위에 놓인 긴 다리를 건넜어요.',
  },
  {
    id: 11,
    level: 'elementary',
    word: 'remember',
    partOfSpeech: '동사',
    options: ['숨기다', '비교하다', '기억하다', '고르다'],
    correctIndex: 2,
    meaning: '기억하다',
    explanation: '배운 내용이나 약속을 잊어버리지 않고 머릿속에 잘 간직하는 것이에요.',
    exampleEn: 'Please remember to bring your umbrella.',
    exampleKo: '우산 챙기는 것을 꼭 기억하세요.',
  },
  {
    id: 12,
    level: 'elementary',
    word: 'together',
    partOfSpeech: '부사',
    options: ['혼자서', '갑자기', '천천히', '함께'],
    correctIndex: 3,
    meaning: '함께',
    explanation: '혼자가 아니라 친구나 가족과 여럿이 힘을 모으거나 같이 있는 모습이에요.',
    exampleEn: 'Let us clean the classroom together.',
    exampleKo: '우리 함께 교실을 청소하자.',
  },
  {
    id: 13,
    level: 'elementary',
    word: 'gentle',
    partOfSpeech: '형용사',
    options: ['온화한', '거친', '날카로운', '차가운'],
    correctIndex: 0,
    meaning: '온화한',
    explanation: '말이나 행동이 부드럽고 따뜻해서 상대를 편안하게 해 주는 모습이에요.',
    exampleEn: 'A gentle breeze blew across the playground.',
    exampleKo: '운동장에 부드럽고 온화한 산들바람이 불었어요.',
  },
  {
    id: 14,
    level: 'elementary',
    word: 'promise',
    partOfSpeech: '명사',
    options: ['실수', '약속', '비밀', '질문'],
    correctIndex: 1,
    meaning: '약속',
    explanation: '앞으로 어떤 일을 꼭 지키겠다고 다른 사람과 정한 다짐이에요.',
    exampleEn: 'He kept his promise to arrive on time.',
    exampleKo: '그는 제시간에 도착하겠다는 약속을 지켰어요.',
  },
  {
    id: 15,
    level: 'elementary',
    word: 'bright',
    partOfSpeech: '형용사',
    options: ['어두운', '좁은', '밝은', '무거운'],
    correctIndex: 2,
    meaning: '밝은',
    explanation: '빛이 환하게 비추거나 기분과 표정이 명랑하고 생기가 넘치는 뜻이에요.',
    exampleEn: 'The stars look very bright in the night sky.',
    exampleKo: '밤하늘에 별들이 아주 밝게 보여요.',
  },
  {
    id: 16,
    level: 'elementary',
    word: 'arrive',
    partOfSpeech: '동사',
    options: ['출발하다', '헤어지다', '돌아가다', '도착하다'],
    correctIndex: 3,
    meaning: '도착하다',
    explanation: '목적지로 이동한 끝에 마침내 그곳에 다다르는 것을 말해요.',
    exampleEn: 'The school bus will arrive at eight o clock.',
    exampleKo: '스쿨버스는 8시에 도착할 거예요.',
  },
  {
    id: 17,
    level: 'elementary',
    word: 'careful',
    partOfSpeech: '형용사',
    options: ['조심스러운', '성급한', '시원한', '단단한'],
    correctIndex: 0,
    meaning: '조심스러운',
    explanation: '다치거나 실수하지 않도록 주위를 살피며 신중하게 행동하는 모습이에요.',
    exampleEn: 'Be careful when you carry the glass cup.',
    exampleKo: '유리컵을 옮길 때 조심하세요.',
  },
  {
    id: 18,
    level: 'elementary',
    word: 'collect',
    partOfSpeech: '동사',
    options: ['버리다', '모으다', '나누다', '만들다'],
    correctIndex: 1,
    meaning: '모으다',
    explanation: '우표나 나뭇잎처럼 관심 있는 물건이나 자료를 하나씩 수집하는 거예요.',
    exampleEn: 'She likes to collect colorful autumn leaves.',
    exampleKo: '그녀는 알록달록한 가을 낙엽 모으는 것을 좋아해요.',
  },
  {
    id: 19,
    level: 'middle',
    word: 'important',
    partOfSpeech: '형용사',
    options: ['중요한', '유명한', '복잡한', '가벼운'],
    correctIndex: 0,
    meaning: '중요한',
    explanation: '꼭 기억하거나 챙겨야 할 만큼 큰 의미와 가치가 있을 때 쓰는 말이에요.',
    exampleEn: 'Getting enough sleep is important for your health.',
    exampleKo: '충분한 수면을 취하는 것은 건강에 중요해요.',
  },
  {
    id: 20,
    level: 'middle',
    word: 'protect',
    partOfSpeech: '동사',
    options: ['공격하다', '보호하다', '낭비하다', '미루다'],
    correctIndex: 1,
    meaning: '보호하다',
    explanation: '자연이나 소중한 친구가 다치거나 망가지지 않도록 안전하게 지켜 주는 것이에요.',
    exampleEn: 'We should protect wild animals and forests.',
    exampleKo: '우리는 야생 동물과 숲을 보호해야 해요.',
  },
  {
    id: 21,
    level: 'middle',
    word: 'curious',
    partOfSpeech: '형용사',
    options: ['긴장한', '자랑스러운', '궁금해하는', '피곤한'],
    correctIndex: 2,
    meaning: '궁금해하는',
    explanation: '새로운 것을 보고 왜 그런지 알고 싶어 하고 호기심이 많은 상태예요.',
    exampleEn: 'She was curious about how airplanes fly.',
    exampleKo: '그녀는 비행기가 어떻게 나는지 궁금해했어요.',
  },
  {
    id: 22,
    level: 'middle',
    word: 'journey',
    partOfSpeech: '명사',
    options: ['약속', '숙제', '선물', '여행'],
    correctIndex: 3,
    meaning: '여행',
    explanation: '한 곳에서 다른 곳으로 멀리 이동하며 새로운 곳을 경험하는 여정이에요.',
    exampleEn: 'Our train journey to Busan took three hours.',
    exampleKo: '부산으로 가는 기차 여행은 세 시간이 걸렸어요.',
  },
  {
    id: 23,
    level: 'middle',
    word: 'improve',
    partOfSpeech: '동사',
    options: ['향상시키다', '줄이다', '반복하다', '멈추다'],
    correctIndex: 0,
    meaning: '향상시키다',
    explanation: '실력이나 상태가 전보다 더 좋아지고 발전하도록 만드는 것을 뜻해요.',
    exampleEn: 'Reading books helps improve your vocabulary.',
    exampleKo: '책을 읽으면 어휘력을 향상시키는 데 도움이 돼요.',
  },
  {
    id: 24,
    level: 'middle',
    word: 'honest',
    partOfSpeech: '형용사',
    options: ['부지런한', '정직한', '조심스러운', '성급한'],
    correctIndex: 1,
    meaning: '정직한',
    explanation: '거짓말을 하지 않고 사실대로 솔직하게 말하고 행동하는 성격을 말해요.',
    exampleEn: 'Everyone trusts Minho because he is honest.',
    exampleKo: '민호는 정직해서 모두가 그를 믿어요.',
  },
  {
    id: 25,
    level: 'middle',
    word: 'confident',
    partOfSpeech: '형용사',
    options: ['수줍은', '불안한', '자신감 있는', '어색한'],
    correctIndex: 2,
    meaning: '자신감 있는',
    explanation: '스스로 잘 해낼 수 있다고 믿고 당당하게 행동하는 마음가짐이에요.',
    exampleEn: 'He felt confident before his English speech.',
    exampleKo: '그는 영어 발표를 앞두고 자신감이 넘쳤어요.',
  },
  {
    id: 26,
    level: 'middle',
    word: 'environment',
    partOfSpeech: '명사',
    options: ['교통수단', '전통문화', '전자제품', '환경'],
    correctIndex: 3,
    meaning: '환경',
    explanation: '우리가 살아가는 주변의 자연과 공기, 물, 땅을 모두 아우르는 말이에요.',
    exampleEn: 'Recycling paper is good for the environment.',
    exampleKo: '종이를 재활용하는 것은 환경에 좋아요.',
  },
  {
    id: 27,
    level: 'middle',
    word: 'discover',
    partOfSpeech: '동사',
    options: ['발견하다', '취소하다', '교환하다', '반대하다'],
    correctIndex: 0,
    meaning: '발견하다',
    explanation: '아직 알려지지 않았거나 숨겨져 있던 사실이나 장소를 새로 찾아내는 것이에요.',
    exampleEn: 'Scientists discovered a new planet far away.',
    exampleKo: '과학자들이 멀리 떨어진 새로운 행성을 발견했어요.',
  },
  {
    id: 28,
    level: 'middle',
    word: 'creative',
    partOfSpeech: '형용사',
    options: ['평범한', '창의적인', '엄격한', '불편한'],
    correctIndex: 1,
    meaning: '창의적인',
    explanation: '남들과 다른 새롭고 기발한 생각을 잘 떠올리고 만들어 내는 성향이에요.',
    exampleEn: 'She wrote a very creative short story.',
    exampleKo: '그녀는 아주 창의적인 짧은 이야기를 썼어요.',
  },
  {
    id: 29,
    level: 'middle',
    word: 'effort',
    partOfSpeech: '명사',
    options: ['결과', '실수', '노력', '휴식'],
    correctIndex: 2,
    meaning: '노력',
    explanation: '목표를 이루기 위해 몸과 마음을 다해 열심히 힘쓰는 과정이에요.',
    exampleEn: 'With steady effort, you can reach your goal.',
    exampleKo: '꾸준한 노력이 있으면 목표에 도달할 수 있어요.',
  },
  {
    id: 30,
    level: 'middle',
    word: 'challenge',
    partOfSpeech: '명사',
    options: ['비밀', '규칙', '습관', '도전'],
    correctIndex: 3,
    meaning: '도전',
    explanation: '쉽지 않지만 해낼 가치가 있는 어려운 일에 용기 내어 맞서는 것이에요.',
    exampleEn: 'Learning a new language is an exciting challenge.',
    exampleKo: '새로운 언어를 배우는 것은 흥미진진한 도전이에요.',
  },
  {
    id: 31,
    level: 'middle',
    word: 'encourage',
    partOfSpeech: '동사',
    options: ['격려하다', '포기하다', '방해하다', '명령하다'],
    correctIndex: 0,
    meaning: '격려하다',
    explanation: '힘들어하는 사람에게 용기와 응원의 말을 건네 힘을 북돋아 주는 것이에요.',
    exampleEn: 'Good friends always encourage each other.',
    exampleKo: '좋은 친구들은 항상 서로를 격려해요.',
  },
  {
    id: 32,
    level: 'middle',
    word: 'achieve',
    partOfSpeech: '동사',
    options: ['망설이다', '달성하다', '의심하다', '놓치다'],
    correctIndex: 1,
    meaning: '달성하다',
    explanation: '오랫동안 바라고 노력해 온 목표를 마침내 이루어 내는 뜻이에요.',
    exampleEn: 'You can achieve your dream step by step.',
    exampleKo: '한 걸음씩 나아가면 꿈을 달성할 수 있어요.',
  },
  {
    id: 33,
    level: 'middle',
    word: 'polite',
    partOfSpeech: '형용사',
    options: ['무례한', '어리석은', '예의 바른', '소심한'],
    correctIndex: 2,
    meaning: '예의 바른',
    explanation: '상대방을 존중하며 바른 말씨와 행동을 갖추는 태도를 뜻해요.',
    exampleEn: 'Saying thank you is a polite habit.',
    exampleKo: '고맙다고 말하는 것은 예의 바른 습관이에요.',
  },
  {
    id: 34,
    level: 'middle',
    word: 'prepare',
    partOfSpeech: '동사',
    options: ['미루다', '후회하다', '거절하다', '준비하다'],
    correctIndex: 3,
    meaning: '준비하다',
    explanation: '시험이나 여행처럼 다가올 일을 위해 미리 계획하고 갖추는 것이에요.',
    exampleEn: 'We need time to prepare for the science fair.',
    exampleKo: '우리는 과학 전시회를 준비할 시간이 필요해요.',
  },
  {
    id: 35,
    level: 'middle',
    word: 'patient',
    partOfSpeech: '형용사',
    options: ['인내심 있는', '성급한', '화난', '지친'],
    correctIndex: 0,
    meaning: '인내심 있는',
    explanation: '기다려야 하거나 어려운 일이 있어도 조급해하지 않고 잘 참는 모습이에요.',
    exampleEn: 'Please be patient while waiting in line.',
    exampleKo: '줄을 서서 기다릴 때는 인내심을 가져 주세요.',
  },
  {
    id: 36,
    level: 'middle',
    word: 'valuable',
    partOfSpeech: '형용사',
    options: ['쓸모없는', '가치 있는', '흔한', '단순한'],
    correctIndex: 1,
    meaning: '가치 있는',
    explanation: '돈으로 따질 수 없을 만큼 소중하거나 큰 도움이 되는 성질을 말해요.',
    exampleEn: 'Time with family is very valuable.',
    exampleKo: '가족과 보내는 시간은 매우 가치 있어요.',
  },
];

function shuffleOptions(question: QuizQuestion): QuizQuestion {
  const indexed = question.options.map((text, idx) => ({
    text,
    isCorrect: idx === question.correctIndex,
  }));

  for (let i = indexed.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = indexed[i];
    indexed[i] = indexed[j];
    indexed[j] = temp;
  }

  const nextCorrectIndex = indexed.findIndex((item) => item.isCorrect) as
    | 0
    | 1
    | 2
    | 3;

  return {
    ...question,
    options: [
      indexed[0].text,
      indexed[1].text,
      indexed[2].text,
      indexed[3].text,
    ],
    correctIndex: nextCorrectIndex,
  };
}

export function buildQuizRound(
  mode: QuizMode,
  playStyle: PlayStyle = 'normal'
): QuizQuestion[] {
  const pool =
    mode === 'all'
      ? [...QUIZ_QUESTIONS]
      : QUIZ_QUESTIONS.filter((item) => item.level === mode);

  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = pool[i];
    pool[i] = pool[j];
    pool[j] = temp;
  }

  if (playStyle === 'survival') {
    return pool.map(shuffleOptions);
  }

  const count = mode === 'all' ? 12 : 10;
  return pool.slice(0, count).map(shuffleOptions);
}

export function getWordsByMode(mode: QuizMode): readonly QuizQuestion[] {
  if (mode === 'all') {
    return QUIZ_QUESTIONS;
  }
  return QUIZ_QUESTIONS.filter((item) => item.level === mode);
}
