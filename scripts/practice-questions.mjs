// Each level has five original questions and fifteen additional questions.
const english = [
  [
    ["Choose the synonym of 'rapid'.", "fast", "slow", "quiet", "late", "Rapid means fast."],
    ["Choose the antonym of 'ancient'.", "modern", "old", "historic", "aged", "Modern is the opposite of ancient."],
    ["Fill in the blank: She ___ to school every day.", "goes", "go", "going", "gone", "A singular subject takes 'goes' in the simple present."],
    ["Choose the correct plural of 'child'.", "children", "childs", "childes", "childrens", "The irregular plural of child is children."],
    ["Choose the correct article: It is ___ umbrella.", "an", "a", "the a", "no article", "Umbrella begins with a vowel sound, so 'an' is appropriate."]
  ],
  [
    ["Choose the synonym of 'assist'.", "help", "hinder", "avoid", "refuse", "Assist means help."],
    ["Choose the antonym of 'generous'.", "stingy", "kind", "helpful", "charitable", "Stingy is the opposite of generous."],
    ["Fill in the blank: The books ___ on the table.", "are", "is", "was", "has", "The plural subject 'books' takes 'are'."],
    ["Choose the correct past tense of 'write'.", "wrote", "writed", "written", "writes", "'Wrote' is the simple past of write."],
    ["Choose the correct preposition: She is interested ___ music.", "in", "on", "at", "with", "The standard phrase is 'interested in'."]
  ],
  [
    ["Choose the synonym of 'diligent'.", "hardworking", "careless", "lazy", "uncertain", "Diligent means hardworking and attentive."],
    ["Choose the antonym of 'scarce'.", "abundant", "rare", "limited", "insufficient", "Abundant is the opposite of scarce."],
    ["Choose the correct sentence.", "He does not know the answer.", "He do not know the answer.", "He does not knows the answer.", "He not knows the answer.", "After 'does not', use the base verb 'know'."],
    ["Fill in the blank: She has lived here ___ 2020.", "since", "for", "from", "during", "Use 'since' with the starting point of a continuing period."],
    ["Choose the correct spelling.", "separate", "seperate", "separrate", "seperete", "'Separate' is the correctly spelled word."]
  ],
  [
    ["Choose the synonym of 'reluctant'.", "unwilling", "eager", "certain", "cheerful", "Reluctant means unwilling or hesitant."],
    ["Choose the antonym of 'expand'.", "contract", "extend", "enlarge", "increase", "Contract means become smaller."],
    ["Choose the sentence with correct agreement.", "Each candidate has a ticket.", "Each candidate have a ticket.", "Each candidates has a ticket.", "Each candidate having a ticket.", "'Each candidate' is singular and takes 'has'."],
    ["Choose the correct conditional: If it rains, we ___ inside.", "will stay", "stayed", "would have stayed", "had stayed", "A real future condition uses present tense in the if-clause and 'will' in the main clause."],
    ["Choose the correct preposition: He apologised ___ the delay.", "for", "at", "with", "from", "The usual construction is 'apologise for' something."]
  ],
  [
    ["Choose the synonym of 'mitigate'.", "lessen", "intensify", "ignore", "cause", "Mitigate means make less severe."],
    ["Choose the antonym of 'transparent'.", "opaque", "clear", "visible", "open", "Opaque is the opposite of transparent."],
    ["Choose the correct sentence.", "Neither of the proposals is ready.", "Neither of the proposals are ready.", "Neither of proposals are ready.", "Neither proposals is ready.", "In formal usage 'neither of' takes a singular verb."],
    ["Choose the correct indirect speech: She said, 'I am tired.'", "She said that she was tired.", "She said that I am tired.", "She said that she is tired yesterday.", "She said that I was tired.", "The pronoun refers to the speaker and the past reporting verb permits backshift to 'was'."],
    ["Choose the correct word: The new policy may ___ attendance.", "affect", "effect", "effects", "effective", "'Affect' is the verb meaning influence."]
  ],
  [
    ["Choose the synonym of 'pragmatic'.", "practical", "idealistic", "careless", "hesitant", "Pragmatic means dealing with matters practically."],
    ["Choose the antonym of 'transient'.", "permanent", "brief", "temporary", "passing", "Transient means temporary; permanent is its opposite."],
    ["Choose the correct passive form: They have approved the plan.", "The plan has been approved.", "The plan had approving.", "The plan has approve.", "The plan is been approved.", "Present perfect passive uses 'has been' plus a past participle."],
    ["Choose the correct sentence.", "Hardly had we arrived when it rained.", "Hardly we had arrived than it rained.", "Hardly had we arrived than it rained.", "Hardly we arrived when had it rained.", "The standard correlative construction is 'hardly ... when' with inversion."],
    ["Choose the correct word: The judge gave an ___ decision.", "impartial", "partiality", "impartially", "impartiality", "The adjective 'impartial' modifies the noun 'decision'."]
  ],
  [
    ["Choose the synonym of 'cogent'.", "convincing", "confusing", "irrelevant", "weak", "A cogent argument is clear and convincing."],
    ["Choose the antonym of 'frugal'.", "extravagant", "thrifty", "economical", "careful", "Extravagant is the opposite of frugal."],
    ["Choose the correct conditional.", "If I had known, I would have helped.", "If I knew, I will have helped.", "If I would have known, I helped.", "If I had knew, I would help.", "The unreal past conditional uses past perfect and 'would have' plus a participle."],
    ["Choose the sentence with correct parallel structure.", "She likes reading, writing and painting.", "She likes reading, to write and painting.", "She likes to read, writing and painting.", "She likes reading, writing and to paint.", "The coordinated items should all use the same grammatical form."],
    ["Choose the correct phrase: The report is consistent ___ the evidence.", "with", "to", "from", "at", "The usual phrase is 'consistent with'."]
  ],
  [
    ["Choose the synonym of 'equivocal'.", "ambiguous", "unambiguous", "certain", "direct", "Equivocal means open to more than one interpretation."],
    ["Choose the antonym of 'bolster'.", "undermine", "support", "strengthen", "reinforce", "Bolster means support; undermine means weaken."],
    ["Choose the correct inversion.", "Not until noon did the meeting begin.", "Not until noon the meeting did begin.", "Not until noon began did the meeting.", "Not until noon did began the meeting.", "A negative introductory phrase triggers auxiliary-subject inversion."],
    ["Choose the sentence with correct agreement.", "The number of applicants has increased.", "The number of applicants have increased.", "The number of applicant have increased.", "The number of applicants were increased.", "The head of the subject is singular 'number', so it takes 'has'."],
    ["Choose the correct word: Her explanation was concise ___ complete.", "yet", "unless", "because of", "despite of", "'Yet' joins two contrasting but compatible qualities."]
  ],
  [
    ["Choose the synonym of 'obviate'.", "make unnecessary", "make inevitable", "postpone", "repeat", "Obviate means remove a need or difficulty."],
    ["Choose the antonym of 'perfunctory'.", "thorough", "cursory", "mechanical", "superficial", "Perfunctory means done with little care; thorough is the opposite."],
    ["Choose the correct subjunctive construction.", "The committee recommended that she be appointed.", "The committee recommended that she is appointed yesterday.", "The committee recommended her that be appointed.", "The committee recommended that she appointed.", "After 'recommended that', the mandative subjunctive uses the base form 'be'."],
    ["Choose the correctly punctuated restrictive clause.", "Students who pass the test may proceed.", "Students, who pass the test, may proceed; this refers only to those who pass.", "Students who pass, the test may proceed.", "Students, who pass the test may proceed.", "A restrictive clause identifying which students is not enclosed in commas."],
    ["Choose the correct meaning of 'untenable'.", "not defensible", "easily defended", "highly profitable", "carefully documented", "An untenable position cannot be defended or maintained."]
  ],
  [
    ["Choose the synonym of 'laconic'.", "concise", "verbose", "hesitant", "confused", "Laconic means using few words."],
    ["Choose the antonym of 'intransigent'.", "compromising", "inflexible", "unyielding", "stubborn", "Intransigent means unwilling to compromise."],
    ["Choose the correct sentence.", "Had the evidence been available, the outcome might have differed.", "Had the evidence was available, the outcome might differ.", "Had the evidence been available, the outcome might has differed.", "Had been the evidence available, the outcome might differed.", "An inverted unreal past conditional uses 'had' before the subject and a past participle."],
    ["Choose the sentence with correct agreement and inversion.", "Not only was the manager absent, but the clerks were also absent.", "Not only the manager was absent, but also were the clerks.", "Not only was the manager absent, but the clerks was also absent.", "Not only were the manager absent, but the clerks was absent.", "Initial 'not only' triggers inversion; plural 'clerks' takes 'were'."],
    ["Choose the correct meaning of 'equivocate'.", "speak ambiguously to avoid commitment", "state a position unequivocally", "prove a result mathematically", "summarise without omissions", "To equivocate is to use ambiguous language to avoid commitment."]
  ]
];

function question(text, choices, correct, explanation, topic) {
  const shift = (text.length + String(correct).length) % choices.length;
  const options = choices.slice(shift).concat(choices.slice(0, shift)).map((value, i) => ({
    id: String.fromCharCode(65 + i), text: String(value)
  }));
  return { question_text: text, options, correct_option_id: options.find(option => option.text === String(correct)).id, explanation, topic };
}

function numeric(text, answer, explanation, topic = "Quantitative Aptitude") {
  const choices = [answer, answer + 1, answer + 2, Math.max(0, answer - 1)];
  if (new Set(choices).size !== 4) throw new Error(`Invalid choices: ${text}`);
  return question(text, choices, answer, explanation, topic);
}

export function extraQuestions(series, level) {
  if (!["ssc", "ibps"].includes(series) || !Number.isInteger(level) || level < 1 || level > 10) {
    throw new Error("Invalid series or level");
  }
  const k = level + (series === "ibps" ? 11 : 0);
  const hard = level >= 7;
  const medium = level >= 4;
  const principal = 100 * (k + 10);
  const cost = 100 * (k + 8);
  const parts = k + 4;
  const work = 2 * (k + 5);
  const distance = 10 * (k + 8);
  const total = 5 * (k + 8);
  const questions = [];

  if (hard) {
    const marked = cost * 2;
    questions.push(numeric(`An item marked at ${marked} is discounted by 10% and then by 20%. What is its sale price?`,
      marked * 72 / 100, `${marked} x 0.9 x 0.8 = ${marked * 72 / 100}.`));
  } else if (medium) {
    questions.push(numeric(`An item costs ${cost} and is sold at a 20% profit. What is its selling price?`,
      cost * 12 / 10, `${cost} x 1.2 = ${cost * 12 / 10}.`));
  } else {
    questions.push(numeric(`What is 10% of ${cost}?`, cost / 10, `10% of ${cost} is ${cost} / 10 = ${cost / 10}.`));
  }

  questions.push(numeric(
    `A sum of ${parts * (medium ? 7 : 5)} is divided in the ratio ${medium ? "3:4" : "2:3"}. What is the larger share?`,
    parts * (medium ? 4 : 3),
    `One part is ${parts}; the larger share is ${parts} x ${medium ? 4 : 3} = ${parts * (medium ? 4 : 3)}.`
  ));
  questions.push(numeric(
    hard ? `A boat covers ${distance * 2} km downstream in 2 hours and ${distance} km upstream in 2 hours. What is its speed in still water, in km/h?`
      : `A vehicle travels ${distance * (medium ? 3 : 2)} km in ${medium ? 3 : 2} hours. What is its average speed in km/h?`,
    hard ? distance * 3 / 4 : distance,
    hard ? `Downstream speed is ${distance}; upstream speed is ${distance / 2}. Still-water speed = (${distance} + ${distance / 2}) / 2 = ${distance * 3 / 4}.`
      : `Speed = distance / time = ${distance} km/h.`
  ));
  questions.push(numeric(
    medium ? `Find the compound interest on ${principal} for 2 years at 10% per year, compounded annually.`
      : `Find the simple interest on ${principal} at 10% per year for 2 years.`,
    medium ? principal * 21 / 100 : principal / 5,
    medium ? `Interest = ${principal} x (1.1² - 1) = ${principal * 21 / 100}.`
      : `Simple interest = ${principal} x 10 x 2 / 100 = ${principal / 5}.`
  ));
  questions.push(numeric(
    hard ? `Two people each complete a job alone in ${work} days. How many days do they take working together?`
      : `If ${medium ? "3x + 5" : "2x"} = ${medium ? 3 * work + 5 : 2 * work}, find x.`,
    hard ? work / 2 : work,
    hard ? `Their combined rate is 2/${work} jobs per day, so the time is ${work / 2} days.`
      : `Solving the equation gives x = ${work}.`
  ));
  questions.push(numeric(
    `The average of ${hard ? 8 : 5} numbers is ${total}. What is their sum?`,
    total * (hard ? 8 : 5),
    `Sum = average x count = ${total} x ${hard ? 8 : 5} = ${total * (hard ? 8 : 5)}.`
  ));

  const step = k + 2;
  const next = medium ? step + 3 + 5 + 7 + 9 : step * 5;
  questions.push(numeric(
    medium ? `Find the next term: ${step}, ${step + 3}, ${step + 8}, ${step + 15}, __.`
      : `Find the next term: ${step}, ${step * 2}, ${step * 3}, ${step * 4}, __.`,
    next,
    medium ? `The successive differences are 3, 5, 7 and 9; the answer is ${next}.`
      : `Each term increases by ${step}; the answer is ${next}.`,
    "Reasoning"
  ));
  questions.push(numeric(
    `In a queue, a person is ${k + 4}th from the front and ${k + 7}th from the back. How many people are in the queue?`,
    2 * k + 10, `Add the positions and subtract the person counted twice: ${k + 4} + ${k + 7} - 1 = ${2 * k + 10}.`, "Reasoning"
  ));
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const code = letters.slice(level - 1, level + 2);
  const encoded = [...code].map(letter => letters[(letters.indexOf(letter) + (hard ? 2 : 1)) % 26]).join("");
  const alternatives = [encoded, code, [...code].reverse().join(""), code + "A"];
  questions.push(question(`In a code, every letter is shifted forward ${hard ? 2 : 1} place(s) in the alphabet. How is ${code} written?`,
    alternatives, encoded, `Shift each letter forward ${hard ? 2 : 1} place(s): ${code} becomes ${encoded}.`, "Reasoning"));
  questions.push(question(
    `All ${series === "ssc" ? "inspectors" : "bankers"} in a group are graduates. No graduate in the group is under ${k + 18}. Which conclusion must be true?`,
    [`No ${series === "ssc" ? "inspector" : "banker"} in the group is under ${k + 18}.`,
      "All graduates in the group have that occupation.", "Everyone in the group is a graduate.", "Some graduates in the group have that occupation."],
    `No ${series === "ssc" ? "inspector" : "banker"} in the group is under ${k + 18}.`,
    "The first group is contained within graduates, all of whom meet the age restriction.", "Reasoning"
  ));
  for (const [text, correct, b, c, d, explanation] of english[level - 1]) {
    questions.push(question(text, [correct, b, c, d], correct, explanation, "English"));
  }
  return questions;
}
