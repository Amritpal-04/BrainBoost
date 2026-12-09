import { ArrowLeft, ArrowRight, BookOpen, Lightbulb } from "lucide-react";
import { Link } from "react-router-dom";
import AnimatedExplanation from "../components/lesson/AnimatedExplanation";
import AptitudePractice from "../components/lesson/AptitudePractice";
import { aptitudePracticeQuestions } from "../data/aptitudePracticeQuestions";

const examples = [
  {
    type: "Direct relationship",
    question: "A is the father of both B and C. How is A related to C?",
    diagram: "      A\n   father\n   /    \\\n  B      C",
    steps: [
      "The clue directly states that A is C's father.",
      "No extra relationship or gender assumption is needed.",
    ],
    shortcut: "Read the named person first: “A is father of C” gives the answer immediately.",
    answer: "A is C's father.",
  },
  {
    type: "Sibling and parent",
    question: "M is the mother of N and P. N is the brother of P. How is M related to P?",
    diagram: "      M\n    mother\n    /    \\\n   N      P",
    steps: [
      "M is explicitly named as the mother of both N and P.",
      "The sibling clue confirms that N and P belong to the same family, but the answer already follows from the first clue.",
    ],
    shortcut: "Find the clue that names both people directly; M is already stated to be P's mother.",
    answer: "M is P's mother.",
  },
  {
    type: "Aunt or uncle",
    question: "K is the sister of L. L is the father of R. How is K related to R?",
    diagram: "   K ---sister--- L\n                    |\n                  father\n                    |\n                    R",
    steps: [
      "L is R's father, so L is one generation above R.",
      "K is L's sister, so K is R's aunt on the father's side.",
      "Because K is female (sister), the precise relation is paternal aunt.",
    ],
    shortcut: "Parent's sister = aunt. The parent named here is the father, so it is a paternal aunt.",
    answer: "K is R's paternal aunt.",
  },
  {
    type: "Grandparents",
    question: "G is the mother of H. H is the father of I. How is G related to I?",
    diagram: "G (female)\n    |\n  mother\n    |\nH (father)\n    |\n  father\n    |\nI",
    steps: [
      "H is I's father, so H is one generation above I.",
      "G is H's mother, so G is two generations above I.",
      "The parent in the middle is I's father, which makes this the paternal side.",
    ],
    shortcut: "Two parent links = grandparent. A father's mother = paternal grandmother.",
    answer: "G is I's paternal grandmother.",
  },
  {
    type: "Maternal side",
    question: "T is the father of S. S is the mother of R. How is T related to R?",
    diagram: "T (father)\n    |\n  father\n    |\nS (mother)\n    |\n  mother\n    |\nR",
    steps: [
      "S is R's mother.",
      "T is S's father, so T is two generations above R.",
      "The connecting parent is R's mother, so T is on the maternal side.",
    ],
    shortcut: "Mother's father = maternal grandfather.",
    answer: "T is R's maternal grandfather.",
  },
  {
    type: "Aunt or uncle",
    question: "A and B are siblings. A is male. B is the mother of C. How is A related to C?",
    diagram: "A (male) ---sibling--- B (mother)\n                              |\n                            mother\n                              |\n                              C",
    steps: [
      "B is C's mother.",
      "A is B's sibling and is explicitly male.",
      "A mother's brother is a maternal uncle.",
    ],
    shortcut: "Mother's brother = maternal uncle. Use the stated gender of A.",
    answer: "A is C's maternal uncle.",
  },
  {
    type: "Sister or brother",
    question: "D is the daughter of E. E is the mother of F. How is D related to F?",
    diagram: "      E (mother)\n       /    \\\n      D      F\n   (daughter)",
    steps: [
      "D and F have the same mother, E.",
      "D is explicitly female because she is E's daughter.",
      "So D is F's sister. The clues do not state F's gender.",
    ],
    shortcut: "Same mother + D is female = D is F's sister. Don't assign a gender to F.",
    answer: "D is F's sister.",
  },
  {
    type: "Grandparents",
    question: "P is the son of Q. Q is the daughter of R. How is R related to P?",
    diagram: "R\n|\nQ (daughter)\n|\nP (son)",
    steps: [
      "Q is P's mother because Q is explicitly P's parent and is a daughter (female).",
      "R is Q's parent, so R is two generations above P.",
      "Since the middle person Q is P's mother, R is on P's maternal side. R's gender is not given.",
    ],
    shortcut: "Two generations up = grandparent; the link goes through P's mother, so say maternal grandparent.",
    answer: "R is P's maternal grandparent. The clues do not tell us whether R is a grandmother or grandfather.",
  },
  {
    type: "Family chain",
    question: "F is the father of G and H. H is the mother of J. How is F related to J?",
    diagram: "      F\n    /   \\\n   G     H (mother)\n           |\n           J",
    steps: [
      "H is J's mother.",
      "F is H's father, so F is two generations above J.",
      "The connection passes through J's mother, making F the maternal grandfather.",
    ],
    shortcut: "Mother's father = maternal grandfather. The sibling G is extra information; ignore it.",
    answer: "F is J's maternal grandfather.",
  },
  {
    type: "Family chain",
    question: "S is the mother of T. T is the father of U. How is S related to U?",
    diagram: "S (mother)\n     |\n   mother\n     |\nT (father)\n     |\n   father\n     |\nU",
    steps: [
      "T is U's father.",
      "S is T's mother, putting S two generations above U.",
      "Because the connection goes through U's father, S is on the paternal side.",
    ],
    shortcut: "Father's mother = paternal grandmother.",
    answer: "S is U's paternal grandmother.",
  },
  {
    type: "Conversation question",
    question: "Maya says, “That boy is the son of my mother's only daughter.” How is the boy related to Maya?",
    diagram: "Maya (her mother's only daughter)\n                 |\n               mother\n                 |\n                boy",
    steps: [
      "Maya is explicitly her mother's only daughter, so “my mother's only daughter” refers to Maya.",
      "The boy is the son of Maya.",
    ],
    shortcut: "Replace “my mother's only daughter” with Maya, then read the remaining clue: “son of Maya.”",
    answer: "The boy is Maya's son.",
  },
  {
    type: "Conversation question",
    question: "Ravi says, pointing to a girl, “She is the daughter of my father's only son.” How is the girl related to Ravi?",
    diagram: "Ravi (his father's only son)\n                 |\n               father\n                 |\n                girl",
    steps: [
      "Ravi is male and is his father's only son, so “my father's only son” refers to Ravi.",
      "The girl is Ravi's daughter.",
    ],
    shortcut: "Replace “my father's only son” with Ravi. A daughter of Ravi is his daughter.",
    answer: "The girl is Ravi's daughter.",
  },
  {
    type: "Conversation question",
    question: "Neha says, pointing to a boy, “His mother is my mother's only daughter.” How is the boy related to Neha?",
    diagram: "Neha (her mother's only daughter)\n                 |\n               mother\n                 |\n                 boy",
    steps: [
      "Neha is female and is her mother's only daughter, so that phrase refers to Neha.",
      "The boy's mother is Neha.",
    ],
    shortcut: "Substitute Neha for “my mother's only daughter”; the boy is her son.",
    answer: "The boy is Neha's son.",
  },
  {
    type: "Coded relation",
    question: "If X + Y means “X is the father of Y” and X - Y means “X is the sister of Y,” then in A + B - C, how is A related to B?",
    diagram: "A + B  =>  A is B's father\nB - C  =>  B is C's sister\nAsked relation: A to B",
    steps: [
      "Replace + with “is the father of”: A is the father of B.",
      "Replace - with “is the sister of”: B is the sister of C.",
      "The question asks for A's relation to B, which is already given by the first decoded statement.",
    ],
    shortcut: "Decode the symbol directly connecting the two people asked about: A + B means A is B's father.",
    answer: "A is B's father.",
  },
  {
    type: "Coded relation",
    question: "If X @ Y means “X is the brother of Y” and X # Y means “X is the mother of Y,” then in A @ B # C, how is A related to C?",
    diagram: "A @ B  =>  A is B's brother\nB # C  =>  B is C's mother\nA is the brother of C's mother",
    steps: [
      "Decode A @ B: A is B's brother.",
      "Decode B # C: B is C's mother.",
      "A is the brother of C's mother, so A is C's maternal uncle.",
    ],
    shortcut: "Mother's brother = maternal uncle. First decode the person immediately before the child.",
    answer: "A is C's maternal uncle.",
  },
  {
    type: "Coded relation",
    question: "If X * Y means “X is the sister of Y” and X + Y means “X is the father of Y,” then in P * Q + R, how is P related to R?",
    diagram: "P * Q  =>  P is Q's sister\nQ + R  =>  Q is R's father\nP is the sister of R's father",
    steps: [
      "Decode P * Q: P is Q's sister.",
      "Decode Q + R: Q is R's father.",
      "P is the sister of R's father, which is a paternal aunt relationship.",
    ],
    shortcut: "Father's sister = paternal aunt. The symbols tell us P is female and Q is R's father.",
    answer: "P is R's paternal aunt.",
  },
];

function ExampleCard({ example, index }) {
  return (
    <article className="rounded-2xl border border-violet-100 bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-extrabold uppercase tracking-wide text-violet-700">
          Example {index + 1} · {example.type}
        </p>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">
          Worked solution
        </span>
      </div>
      <h3 className="mt-3 text-lg font-extrabold leading-7">{example.question}</h3>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-slate-50 p-4" aria-label={`Diagram for example ${index + 1}`}>
          <h4 className="text-sm font-extrabold text-slate-800">Relationship sketch</h4>
          <pre className="mt-2 overflow-x-auto whitespace-pre-wrap font-mono text-sm leading-6 text-slate-700">
            {example.diagram}
          </pre>
        </section>
        <section className="rounded-xl bg-violet-50 p-4">
          <h4 className="text-sm font-extrabold text-violet-950">Quick shortcut</h4>
          <p className="mt-2 text-sm leading-6 text-violet-950">{example.shortcut}</p>
          <p className="mt-3 border-t border-violet-200 pt-3 text-sm font-extrabold leading-6 text-violet-950">
            Answer: {example.answer}
          </p>
        </section>
      </div>

      <AnimatedExplanation steps={example.steps} diagram={example.diagram} />
    </article>
  );
}

export default function BloodRelationsLesson() {
  const sections = [...new Set(examples.map(({ type }) => type))];

  return (
    <>
      <Link
        className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-violet-700 hover:text-violet-900 hover:underline"
        to="/home#learn"
      >
        <ArrowLeft size={16} aria-hidden="true" /> Back to dashboard
      </Link>

      <section className="mt-3 rounded-2xl bg-linear-to-br from-violet-700 to-indigo-800 p-6 text-white sm:p-9">
        <div className="flex items-center gap-2 text-sm font-bold text-violet-100">
          <BookOpen size={17} aria-hidden="true" /> Logical thinking · Complete lesson
        </div>
        <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">Blood Relations</h1>
        <p className="mt-3 max-w-3xl text-base leading-7 text-violet-100">
          Learn to turn family clues into a simple relationship map. Compare a quick shortcut with a full worked solution in each of these 16 examples.
        </p>
        <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-sm font-bold">
          <Lightbulb size={16} aria-hidden="true" /> Work from the named person; never guess an unstated gender.
        </p>
      </section>

      <section aria-labelledby="method-heading" className="mt-6 rounded-2xl border border-violet-100 bg-white p-5 sm:p-7">
        <h2 id="method-heading" className="text-xl font-extrabold">A reliable method</h2>
        <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <li className="rounded-xl bg-slate-50 p-4 text-sm leading-6"><strong>1. Anchor:</strong> Circle the person the question asks about.</li>
          <li className="rounded-xl bg-slate-50 p-4 text-sm leading-6"><strong>2. Translate:</strong> Turn each clue into one parent, child, or sibling link.</li>
          <li className="rounded-xl bg-slate-50 p-4 text-sm leading-6"><strong>3. Sketch:</strong> Draw parent links vertically and sibling links across.</li>
          <li className="rounded-xl bg-slate-50 p-4 text-sm leading-6"><strong>4. Verify:</strong> Check the generation, maternal/paternal side, and stated gender.</li>
        </ol>
        <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950">
          <strong>Generation shortcut:</strong> A parent is one generation up, a child is one down, and a sibling is on the same level. “Mother's brother” is a maternal uncle; “father's sister” is a paternal aunt.
        </p>
      </section>

      <section aria-labelledby="examples-heading" className="mt-8">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="examples-heading" className="text-2xl font-extrabold tracking-tight">{examples.length} worked examples</h2>
            <p className="mt-1 text-sm leading-6 text-slate-600">Direct links, multi-generation chains, conversation questions, and coded relations.</p>
          </div>
          <a className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-violet-700 hover:underline" href="#lesson-examples">
            Start examples <ArrowRight size={16} aria-hidden="true" />
          </a>
        </div>
        <div id="lesson-examples" className="grid gap-4 scroll-mt-6">
          {examples.map((example, index) => (
            <ExampleCard key={`${example.type}-${index}`} example={example} index={index} />
          ))}
        </div>
        <p className="mt-5 text-sm text-slate-500">
          Question types covered: {sections.join(", ")}.
        </p>
      </section>
      <AptitudePractice questions={aptitudePracticeQuestions["blood-relations"]} />
    </>
  );
}
