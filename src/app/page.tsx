import Link from "next/link";

const steps = [
  { n: "1", title: "Тақырыпты таңдау", text: "Тоқсан, КТЖ сабағы және оқу мақсаты бойынша." },
  { n: "2", title: "ЖИ генерациясы", text: "ФБ немесе БЖБ тапсырмалары: дұрыс жауап, дескриптор, балл." },
  { n: "3", title: "Тексеру және бекіту", text: "Мұғалім өңдейді, бекітеді, сапасын бағалайды." },
  { n: "4", title: "Сыныпқа беру", text: "Оқушылар орындайды, нәтиже автоматты тексеріледі." },
];

export default function HomePage() {
  return (
    <div className="space-y-10">
      <section className="rounded-2xl bg-linear-to-br from-brand-900 to-brand-600 px-6 py-12 text-white sm:px-10">
        <p className="text-sm uppercase tracking-wide text-brand-100">7-сынып · Информатика және жасанды интеллект</p>
        <h1 className="mt-3 max-w-3xl text-3xl font-bold leading-tight sm:text-4xl">
          Жасанды интеллект негізінде бақылау тапсырмаларын әзірлеу
        </h1>
        <p className="mt-4 max-w-2xl text-brand-100">
          Мұғалім КТЖ тақырыбы мен оқу мақсатына сәйкес формативті (ФБ) және бөлім бойынша жиынтық
          бағалау (БЖБ) тапсырмаларын жасайды, тексереді және оқушыларға береді.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/login" className="btn bg-white text-brand-900 hover:bg-brand-50">
            Кіру
          </Link>
          <Link href="/register/teacher" className="btn border border-white/40 text-white hover:bg-white/10">
            Мұғалім ретінде тіркелу
          </Link>
          <Link href="/register/student" className="btn border border-white/40 text-white hover:bg-white/10">
            Оқушы ретінде тіркелу
          </Link>
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold">Қалай жұмыс істейді</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s) => (
            <div key={s.n} className="card">
              <div className="grid h-8 w-8 place-items-center rounded-full bg-brand-100 font-semibold text-brand-700">
                {s.n}
              </div>
              <h3 className="mt-3 font-semibold">{s.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{s.text}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
