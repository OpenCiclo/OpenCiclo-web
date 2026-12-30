// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import type { LearnArticle } from "@/lib/learn/articles";

export const PUBERTY_ARTICLES: LearnArticle[] = [
  {
    slug: "puberty-changes",
    category: "puberty",
    reviewedAt: "2026-10-04",
    sources: [
      { label: "MedlinePlus — Puberty", href: "https://medlineplus.gov/puberty.html" },
      { label: "KidsHealth — All about puberty (for kids)", href: "https://kidshealth.org/en/kids/puberty.html" },
      { label: "NHS — Starting your periods", href: "https://www.nhs.uk/conditions/periods/starting-periods/" },
      { label: "NICHD — About puberty and precocious puberty", href: "https://www.nichd.nih.gov/health/topics/puberty/conditioninfo" },
      { label: "Office on Women's Health — Your menstrual cycle", href: "https://www.womenshealth.gov/menstrual-cycle/your-menstrual-cycle" },
    ],
    related: ["first-period", "period-products", "body-image"],
    es: {
      title: "Pubertad: qué cambia",
      summary: "La pubertad es cuando tu cuerpo empieza a hacerse adulto. En las chicas suele empezar entre los 8 y los 13 años. Aquí verás qué cambia en tu cuerpo y en tus emociones.",
      sections: [
        {
          heading: "Qué es la pubertad",
          body: "La pubertad es la etapa en la que tu cuerpo pasa de ser el de un niño o una niña al de una persona adulta. En las chicas suele empezar entre los 8 y los 13 años. En los chicos suele ser entre los 9 y los 14. Empieza cuando una pequeña glándula que está en la base del cerebro envía hormonas. Las hormonas son mensajeros químicos que viajan por la sangre. En las chicas, les indican a los ovarios que fabriquen una hormona llamada estrógeno. Esta hormona causa muchos de los cambios.",
        },
        {
          heading: "Cambios en tu cuerpo",
          body: "En la mayoría de las chicas, la primera señal es que los pechos empiezan a crecer. Empieza como una pequeña hinchazón debajo de cada pezón. A menudo un lado empieza antes que el otro, y la zona puede doler un poco. Es normal. Después, empieza a salir vello alrededor de los genitales (vello púbico) y en las axilas. También crecerás en altura muy rápido durante unos 2 o 3 años. Esto se llama estirón. Tus caderas se ensanchan y tu cuerpo tiene más curvas. Los chicos también cambian. Su voz se vuelve más grave y empieza a salirles pelo en la cara.",
        },
        {
          heading: "El flujo vaginal y tu primer periodo",
          body: "Puede que notes un líquido blanco o transparente en tu ropa interior. Se llama flujo vaginal. Es normal y ayuda a mantener limpia la vagina. A menudo empieza entre 6 meses y un año antes del primer periodo. El periodo suele llegar al final, unos 2 años después de que empiecen a crecer los pechos. La mayoría de las chicas tienen su primer periodo hacia los 12 años.",
        },
        {
          heading: "Sudor, olor y granos",
          body: "Durante la pubertad, puede que sudes más y que tu cuerpo empiece a oler. Ducharte cada día ayuda. Un desodorante ayuda con el olor, y un antitranspirante además reduce el sudor. A muchas personas jóvenes también les salen granos (acné). Lávate la cara con suavidad por la mañana y por la noche con agua tibia y un limpiador suave. Intenta no apretarte ni pellizcarte los granos.",
        },
        {
          heading: "Emociones nuevas",
          body: "La pubertad puede traer emociones nuevas y fuertes. Tu estado de ánimo puede cambiar rápido, y puede que algunas cosas te afecten más que antes. A veces puede que no tengas claro cómo te sientes. También puede que empieces a sentir atracción por otras personas. Es una parte normal de crecer. Hablar con alguien de confianza puede ayudarte. Si te sientes triste o sin ánimo la mayor parte del tiempo, o piensas en hacerte daño, cuéntaselo a una persona adulta de confianza o pide ayuda de inmediato.",
        },
        {
          heading: "Cada persona crece a su ritmo",
          body: "Cada persona crece a una velocidad distinta. Puede que tus amigas o amigos empiecen la pubertad antes o después que tú, y al final la mayoría de las diferencias desaparecen. Si tienes preguntas, habla con tu madre, tu padre o la persona que te cuida, con un médico o una enfermera, con la enfermera o el enfermero de la escuela, con una profesora o un profesor, o con otra persona adulta de confianza. Consulta con un médico o una enfermera si la pubertad empieza antes de los 8 años, o si a los 13 no tienes ninguna señal de pubertad. Consulta también si a los 15 años no te ha venido el periodo, o si no te ha venido en los 3 años siguientes a que empezaran a crecer los pechos.",
        },
      ],
      notice: "Esta es información general. Cada persona vive la pubertad a su ritmo. Si algo te preocupa, habla con tu madre, tu padre o la persona que te cuida, o con un médico o una enfermera.",
    },
    en: {
      title: "Puberty: what changes",
      summary: "Puberty is when your body starts to grow up. For girls it usually starts between ages 8 and 13. Here is what changes in your body and your feelings.",
      sections: [
        {
          heading: "What puberty is",
          body: "Puberty is the time when your body changes from a child's body into an adult's. For girls, it usually starts between ages 8 and 13. For boys, it is usually between 9 and 14. It starts when a small gland at the bottom of your brain sends out hormones. Hormones are chemical messengers in your blood. In girls, they tell the ovaries to make a hormone called oestrogen. This causes many of the changes.",
        },
        {
          heading: "Changes in your body",
          body: "For most girls, the first sign is breasts starting to grow. It begins as a small swelling under each nipple. Often one side starts first, and the area can feel a bit sore. This is normal. Next, hair starts to grow around your genitals (pubic hair) and under your arms. You will also grow taller quickly for about 2 to 3 years. This is called a growth spurt. Your hips get wider and your body gets curvier. Boys change too. Their voice gets deeper, and hair starts to grow on their face.",
        },
        {
          heading: "Discharge and your first period",
          body: "You may notice some white or clear fluid in your underwear. This is called vaginal discharge. It is normal, and it helps keep your vagina clean. It often starts about 6 months to a year before your first period. Periods usually come last, about 2 years after your breasts start to grow. Most girls get their first period at around age 12.",
        },
        {
          heading: "Sweat, smell and spots",
          body: "During puberty, you may sweat more, and your body can start to smell. A shower every day helps. A deodorant helps with smell, and an antiperspirant also reduces sweat. Lots of young people get spots (acne) too. Gently wash your face morning and night with warm water and a mild cleanser. Try not to squeeze or pick your spots.",
        },
        {
          heading: "New feelings",
          body: "Puberty can bring strong new feelings. Your mood may change quickly, and things may upset you more than they used to. At times you may not be sure how you feel. You may also start to feel attracted to other people. This is a normal part of growing up. Talking to someone you trust can help. If you feel low most of the time, or think about hurting yourself, tell an adult you trust or get help straight away.",
        },
        {
          heading: "Everyone grows at their own pace",
          body: "Everyone grows at a different speed. Your friends might start puberty before or after you, and most differences are gone by the end. If you have questions, talk to a parent or carer, a doctor or nurse, a school nurse, a teacher or another adult you trust. See a doctor or nurse if puberty starts before age 8, or if you have no signs of puberty by 13. Also go if your periods have not started by 15, or within 3 years of your breasts starting to grow.",
        },
      ],
      notice: "This is general information. Everyone goes through puberty at their own pace. If you are worried, talk to a parent, carer, doctor or nurse.",
    },
  },
  {
    slug: "first-period",
    category: "puberty",
    reviewedAt: "2026-10-04",
    sources: [
      { label: "NHS — Starting your periods", href: "https://www.nhs.uk/conditions/periods/starting-periods/" },
      { label: "KidsHealth — All about periods (for teens)", href: "https://kidshealth.org/en/teens/menstruation.html" },
      { label: "Office on Women's Health — Your menstrual cycle", href: "https://www.womenshealth.gov/menstrual-cycle/your-menstrual-cycle" },
      { label: "Office on Women's Health — Period problems", href: "https://www.womenshealth.gov/menstrual-cycle/period-problems" },
      { label: "NHS — Toxic shock syndrome", href: "https://www.nhs.uk/conditions/toxic-shock-syndrome/" },
    ],
    related: ["period-products", "teen-period-problems", "puberty-changes"],
    es: {
      title: "Tu primer periodo",
      summary: "La mayoría de las personas tienen su primer periodo hacia los 12 años, unos 2 años después de que empiecen a crecer los pechos. Aquí verás cómo es, qué usar y cómo prepararte.",
      sections: [
        {
          heading: "Qué es un periodo",
          body: "El periodo es cuando sale un poco de sangre por la vagina durante unos días. Cada mes, el revestimiento del útero (matriz) se hace más grueso. Así el cuerpo se prepara para un posible embarazo en el futuro. Cuando no hay embarazo, el revestimiento se desprende y sale del cuerpo. Ese es tu periodo. Es una parte normal y sana de crecer.",
        },
        {
          heading: "Cuándo puede llegar",
          body: "La mayoría de las chicas tienen su primer periodo hacia los 12 años. Pero cualquier edad entre los 8 y los 15 puede ser normal. Algunas señales de que se acerca son que los pechos empezaron a crecer hace unos 2 años, que tienes vello en las axilas y alrededor de los genitales, y que hay flujo vaginal blanco o transparente en tu ropa interior. El flujo vaginal suele empezar entre 6 meses y un año antes del primer periodo.",
        },
        {
          heading: "Cómo es",
          body: "Tu primer periodo puede ser corto. Al principio a menudo solo hay una pequeña mancha roja o marrón en la ropa interior, no mucha sangre. La sangre del periodo puede ser roja o marrón. Un periodo suele durar unos 5 días. En todo el periodo solo se pierden unas pocas cucharadas de sangre. Muchas personas tienen cólicos en la parte baja del abdomen, sobre todo los primeros días. Una almohadilla térmica sobre el abdomen puede ayudar. También los analgésicos como el ibuprofeno, pero antes pregunta a tu madre, tu padre, la persona que te cuida o un farmacéutico o farmacéutica.",
        },
        {
          heading: "Toallas higiénicas y otros productos",
          body: "Las toallas higiénicas (compresas), los tampones, las copas menstruales y la ropa interior menstrual se pueden usar sin peligro, incluso en tu primer periodo. Muchas personas empiezan con toallas higiénicas, porque los tampones y las copas requieren práctica. Cambia la toalla higiénica cada pocas horas. Nunca dejes un tampón puesto más de 8 horas, por el riesgo de síndrome de shock tóxico (SST), una enfermedad poco frecuente pero grave. Si mientras usas un tampón, una copa o un disco te da de repente fiebre alta, vómitos o una erupción en la piel, o sientes mareo o que te vas a desmayar, sácatelo y busca atención médica de inmediato. Si te sientes muy mal, notas confusión o te cuesta respirar, llama al número de emergencias de tu país (por ejemplo, 911 en México o 112 en España).",
        },
        {
          heading: "Cómo prepararte",
          body: "Ayuda llevar una o dos toallas higiénicas en la mochila antes de que llegue tu primer periodo. Si te viene en la escuela y no llevas nada, pide ayuda a una profesora o un profesor, o a la enfermera o el enfermero de la escuela. Habla con tu madre, tu padre, la persona que te cuida u otra persona adulta de confianza sobre lo que podrías necesitar. Durante el primer año o los dos primeros años, los periodos suelen llegar en momentos distintos. Es normal mientras tu cuerpo se adapta.",
        },
        {
          heading: "Cuándo hablar con un médico",
          body: "Habla con un médico o una enfermera si a los 15 años no te ha venido el periodo. Habla también con uno si no te ha venido en los 3 años siguientes a que empezaran a crecer los pechos, o si te vino antes de los 8 años. Consulta también si tus periodos siguen sin ser regulares después de 2 años, o si un periodo dura más de 7 días. Consulta si necesitas cambiarte la toalla higiénica o el tampón cada 1 o 2 horas, o si tienes cólicos fuertes y los analgésicos no te ayudan. Pide ayuda urgente si el sangrado es muy abundante y sientes mareo o que te vas a desmayar.",
        },
      ],
      notice: "Esta es información general. Cada cuerpo tiene su propio ritmo. Si tienes preguntas o dudas, habla con tu madre, tu padre o la persona que te cuida, o con un médico o una enfermera.",
    },
    en: {
      title: "Your first period",
      summary: "Most people get their first period at around age 12, about 2 years after their breasts start to grow. Here is what it is like, what to use and how to be ready.",
      sections: [
        {
          heading: "What a period is",
          body: "A period is when a small amount of blood comes out of your vagina for a few days. Each month, the lining of your womb (uterus) gets thicker. This gets your body ready for a possible pregnancy in the future. When there is no pregnancy, the lining comes away and leaves your body. That is your period. It is a normal, healthy part of growing up.",
        },
        {
          heading: "When it might come",
          body: "Most girls get their first period at around age 12. But anywhere from 8 to 15 can be normal. Signs that it is getting close include breasts that started growing about 2 years ago, hair under your arms and around your genitals, and white or clear discharge in your underwear. Discharge often starts 6 months to a year before your first period.",
        },
        {
          heading: "What it is like",
          body: "Your first period might be short. At first there is often only a small red or brown mark on your underwear, not a lot of blood. Period blood can be red or brown. A period usually lasts about 5 days. Over the whole period, you lose only a few tablespoons of blood. Many people get cramps in their lower tummy, mostly in the first days. A heat pad on your tummy can help. So can painkillers such as ibuprofen, but ask a parent, carer or pharmacist first.",
        },
        {
          heading: "Pads and other products",
          body: "Pads, tampons, menstrual cups and period underwear are all safe to use, even for your first period. Many people start with pads, because tampons and cups take practice. Change a pad every few hours. Never leave a tampon in for more than 8 hours, because of the risk of toxic shock syndrome (TSS), a rare but serious illness. If you suddenly get a high fever, vomiting or a rash, or feel dizzy or faint, while using a tampon, cup or disc, take it out and get medical help straight away. If you feel very unwell or confused, or have trouble breathing, call your local emergency number.",
        },
        {
          heading: "Being ready",
          body: "It helps to carry a pad or two in your school bag before your first period starts. If your period starts at school and you have nothing with you, ask a teacher or the school nurse. Talk to a parent, carer or another adult you trust about what you might need. For the first year or two, periods often come at different times. This is normal while your body settles.",
        },
        {
          heading: "When to talk to a doctor",
          body: "Talk to a doctor or nurse if your periods have not started by 15. Also talk to one if they have not started within 3 years of your breasts starting to grow, or if they started before age 8. Go too if your periods are still not regular after 2 years, or if a period lasts more than 7 days. Get checked if you need to change a pad or tampon every 1 to 2 hours, or if cramps are bad and painkillers do not help. Get urgent help if you bleed very heavily and feel dizzy or faint.",
        },
      ],
      notice: "This is general information. Every body has its own timing. If you have questions or worries, talk to a parent, carer, doctor or nurse.",
    },
  },
  {
    slug: "teen-period-problems",
    category: "puberty",
    reviewedAt: "2026-10-16",
    sources: [
      { label: "KidsHealth — PMS, cramps and irregular periods (for teens)", href: "https://kidshealth.org/en/teens/menstrual-problems.html" },
      { label: "KidsHealth — All about periods (for teens)", href: "https://kidshealth.org/en/teens/menstruation.html" },
      { label: "Office on Women's Health — Period problems", href: "https://www.womenshealth.gov/menstrual-cycle/period-problems" },
      { label: "Office on Women's Health — Your menstrual cycle", href: "https://www.womenshealth.gov/menstrual-cycle/your-menstrual-cycle" },
      { label: "CDC — Bleeding disorders in tweens and teens", href: "https://www.cdc.gov/female-blood-disorders/about/information-for-adolescents.html" },
      { label: "KidsHealth — Abnormal uterine bleeding (for teens)", href: "https://kidshealth.org/en/teens/aub.html" },
    ],
    related: ["period-pain", "heavy-periods", "bleeding-disorders"],
    es: {
      title: "Problemas del periodo en la adolescencia",
      summary: "En los primeros años, es frecuente que los periodos sean irregulares y que haya cólicos. Casi todo esto es normal, pero algunos problemas necesitan un médico. Aquí verás cómo distinguirlos.",
      sections: [
        {
          heading: "Periodos irregulares al principio",
          body: "Durante los primeros dos años, es normal que los periodos lleguen en momentos distintos. Son frecuentes los ciclos de más de 38 días. En la mayoría de las personas, los ciclos se ajustan al rango habitual de las personas adultas, de unos 24 a 38 días, en 2 o 3 años. El estrés y los cambios grandes de peso también pueden afectar a los periodos. Si has tenido relaciones sexuales y el periodo se retrasa, podrías estar embarazada. Hazte una prueba de embarazo o habla con un médico o una enfermera.",
        },
        {
          heading: "Cólicos y qué ayuda",
          body: "Los cólicos se producen cuando unas sustancias químicas llamadas prostaglandinas hacen que el músculo del útero (matriz) se contraiga. Son más frecuentes los primeros días del periodo. Una almohadilla térmica sobre el abdomen puede ayudar. Los analgésicos como el ibuprofeno o el naproxeno funcionan mejor si los tomas en cuanto notas los primeros cólicos. Pregunta a tu madre, tu padre, la persona que te cuida o un farmacéutico o farmacéutica qué medicamento es el adecuado para ti, y sigue las instrucciones que vienen con él.",
        },
        {
          heading: "SPM: cambios antes del periodo",
          body: "Algunas personas se sienten diferentes los días antes del periodo. Esto se llama síndrome premenstrual (SPM). Puede que tengas cambios de humor, tristeza, ansiedad, irritabilidad o cansancio. También puedes tener hinchazón, dolor de espalda, pechos sensibles o granos (acné). Hacer ejercicio con regularidad y tomar menos cafeína y menos sal puede ayudar. Si el SPM es tan fuerte que interfiere en tu vida diaria, habla con un médico. Si te sientes muy triste o sin ánimo, o piensas en hacerte daño, cuéntaselo a una persona adulta de confianza o pide ayuda de inmediato.",
        },
        {
          heading: "Periodos abundantes o largos",
          body: "En la adolescencia, algunas personas tienen periodos abundantes. Las señales incluyen necesitar cambiarte la toalla higiénica (compresa) o el tampón cada 1 o 2 horas, o periodos que duran más de 7 días. Expulsar coágulos de más de unos 2.5 cm, el tamaño de una moneda grande, es otra señal. El sangrado abundante puede causar anemia, que puede provocarte cansancio, debilidad o mareo. A esta edad, los periodos abundantes a menudo se relacionan con cambios hormonales. A veces son una señal de un trastorno de la coagulación de la sangre, como la enfermedad de von Willebrand. Es más probable si además te salen moretones con facilidad, tienes sangrados de nariz difíciles de parar o tienes algún familiar con un trastorno de la coagulación.",
        },
        {
          heading: "Cuándo consultar con un médico o una enfermera",
          body: "Consulta con un médico o una enfermera si tienes 15 años y todavía no te ha venido el periodo. Consulta también si no te ha venido en los 3 años siguientes a que empezaran a crecer los pechos. Ve también si tus periodos siguen sin ser regulares después de 2 años, o si eran regulares y luego desaparecen durante 3 meses. Los periodos abundantes, el sangrado entre periodos y los cólicos que te obligan a quedarte en casa sin ir a la escuela son otros motivos para consultar. Registrar tus periodos en Ciclo puede ayudarte a explicar lo que te pasa. Pide ayuda urgente si el sangrado es muy abundante y sientes mareo o que te vas a desmayar. Pide también ayuda urgente si tienes un dolor repentino e intenso en la parte baja del abdomen, sobre todo si podrías estar embarazada.",
        },
      ],
      notice: "Esta es información general. Si tus periodos te preocupan, habla con tu madre, tu padre o la persona que te cuida, o con un médico o una enfermera. Pueden ayudarte.",
    },
    en: {
      title: "Period problems in teens",
      summary: "In the first few years, periods are often irregular and cramps are common. Most of this is normal, but some problems need a doctor. Here is how to tell the difference.",
      sections: [
        {
          heading: "Irregular periods at first",
          body: "For the first couple of years, it is normal for periods to come at different times. Cycles longer than 38 days are common. Most people's cycles settle into the usual adult range, about 24 to 38 days, within 2 to 3 years. Stress and big weight changes can also affect periods. If you have had sex and your period is late, you could be pregnant. Take a pregnancy test or talk to a doctor or nurse.",
        },
        {
          heading: "Cramps and what helps",
          body: "Cramps happen when chemicals called prostaglandins make the muscle of the womb (uterus) tighten. They are most common in the first days of a period. A heat pad on your tummy can help. Painkillers such as ibuprofen or naproxen work best if you take them at the first sign of cramps. Ask a parent, carer or pharmacist which medicine is right for you, and follow the leaflet.",
        },
        {
          heading: "PMS: changes before a period",
          body: "Some people feel different in the days before a period. This is called premenstrual syndrome (PMS). You might feel moody, sad, anxious, irritable or tired. You might also get bloating, backache, sore breasts or spots. Regular exercise, less caffeine and less salt may help. If PMS is so bad that it gets in the way of everyday life, talk to a doctor. If you feel very low or think about harming yourself, tell an adult you trust or get help straight away.",
        },
        {
          heading: "Heavy or long periods",
          body: "Some teens have heavy periods. Signs include needing to change a pad or tampon every 1 to 2 hours, or periods that last more than 7 days. Passing clots bigger than about 2.5 cm, the size of a large coin, is another sign. Heavy bleeding can cause anaemia, which can make you feel tired, weak or dizzy. In teens, heavy periods are often linked to hormone changes. Sometimes they are a sign of a bleeding disorder, such as von Willebrand disease. This is more likely if you also bruise easily, have nosebleeds that are hard to stop, or have a relative with a bleeding disorder.",
        },
        {
          heading: "When to see a doctor or nurse",
          body: "See a doctor or nurse if you are 15 and your periods have not started. Also go if they have not started within 3 years of your breasts starting to grow. Go too if your periods are still not regular after 2 years, or if they were regular and then stop for 3 months. Heavy periods, bleeding between periods and cramps that keep you home from school are other reasons to go. Logging your periods in Ciclo can help you explain what is happening. Get urgent help if you bleed very heavily and feel dizzy or faint. Also get urgent help for sudden, severe pain in your lower tummy, especially if you might be pregnant.",
        },
      ],
      notice: "This is general information. If your periods worry you, talk to a parent, carer, doctor or nurse. They can help.",
    },
  },
  {
    slug: "talking-to-kids",
    category: "puberty",
    reviewedAt: "2026-10-04",
    sources: [
      { label: "KidsHealth — Talking to your child about periods", href: "https://kidshealth.org/en/parents/talk-about-menstruation.html" },
      { label: "NHS — Starting your periods", href: "https://www.nhs.uk/conditions/periods/starting-periods/" },
      { label: "KidsHealth — All about periods (for teens)", href: "https://kidshealth.org/en/teens/menstruation.html" },
      { label: "Office on Women's Health — Period problems", href: "https://www.womenshealth.gov/menstrual-cycle/period-problems" },
      { label: "NICHD — About puberty and precocious puberty", href: "https://www.nichd.nih.gov/health/topics/puberty/conditioninfo" },
      { label: "Office on Women's Health — Your menstrual cycle", href: "https://www.womenshealth.gov/menstrual-cycle/your-menstrual-cycle" },
    ],
    related: ["first-period", "puberty-changes", "period-products"],
    es: {
      title: "Hablar del periodo con tu hijo o hija",
      summary: "Desde los 6 o 7 años, los niños y las niñas pueden entender una explicación sencilla del periodo. Las conversaciones breves y frecuentes hacen más fácil explicar lo básico mucho antes de que llegue el primer periodo.",
      sections: [
        {
          heading: "Empieza pronto y sigue hablando",
          body: "Desde los 6 o 7 años, los niños y las niñas suelen poder entender una explicación sencilla del periodo. En lugar de una sola gran charla, ten muchas conversaciones cortas y añade detalles a medida que tu hijo o hija crece. Los momentos cotidianos lo hacen más fácil, como una pregunta sobre el cuerpo o los bebés, o cuando compras toallas higiénicas (compresas) o tampones en la tienda. Responde a sus preguntas de forma clara y directa. Si no sabes una respuesta, no pasa nada por decirlo y buscarla juntos.",
        },
        {
          heading: "Qué explicar",
          body: "Explica que cada mes el revestimiento del útero (matriz) se prepara por si hay un embarazo. Si no hay embarazo, el revestimiento se desprende y sale del cuerpo por la vagina en forma de periodo. Un periodo suele durar unos 5 días, y la cantidad de sangre es pequeña, solo unas pocas cucharadas. Los cólicos son frecuentes, sobre todo los primeros días, y cosas como una almohadilla térmica pueden ayudar.",
        },
        {
          heading: "Señales de que se acerca el primer periodo",
          body: "Lo más habitual es que el primer periodo llegue hacia los 12 años, pero cualquier edad entre los 8 y los 15 puede ser normal. Cada cuerpo tiene su propio ritmo. El primer periodo suele llegar unos 2 años después de que empiecen a crecer los pechos. El vello en las axilas y el vello púbico son otras señales. El flujo vaginal blanco o transparente en la ropa interior suele empezar entre 6 meses y un año antes del primer periodo. Si todavía no has hablado del tema, este es un buen momento.",
        },
        {
          heading: "Prepararse juntos",
          body: "Ayuda a tu hijo o hija a llevar una o dos toallas higiénicas en la mochila antes de su primer periodo. Las toallas higiénicas, los tampones, las copas menstruales y la ropa interior menstrual se pueden usar sin peligro desde el principio, pero muchas personas jóvenes empiezan con toallas higiénicas porque los tampones y las copas requieren práctica. Hazle saber que, si el periodo le llega en la escuela, una profesora, un profesor o la enfermera o el enfermero de la escuela pueden ayudarle. Explícale que los periodos suelen ser irregulares durante los primeros dos años, y que es normal.",
        },
        {
          heading: "Incluye a los chicos y encuentra lo que funciona",
          body: "Los chicos también deberían aprender sobre el periodo, así que incluye a tus hijos varones en estas conversaciones. Si hablar cara a cara resulta incómodo para alguno de los dos, leer un libro o ver un video juntos puede ser una forma más fácil de empezar. Cuando empiecen los periodos, anotar las fechas en un calendario o en Ciclo puede ayudar a tu hijo o hija a conocer su patrón y a notar cualquier cosa fuera de lo normal.",
        },
        {
          heading: "Cuándo consultar con un médico o una enfermera",
          body: "Pide cita si tu hijo o hija tiene 15 años y no le ha venido el periodo, o si no le ha venido en los 3 años siguientes a que empezaran a crecerle los pechos. Pide cita también si muestra señales de pubertad, como el crecimiento de los pechos, antes de los 8 años, o si tiene un periodo antes de los 8. Consulta también con un médico o una enfermera si sus periodos son muy abundantes o siguen sin ser regulares después de unos 2 años. Los cólicos intensos que no mejoran con ibuprofeno son otro motivo para consultar. Pide ayuda urgente si el sangrado es muy abundante y siente mareo o que se va a desmayar.",
        },
      ],
      notice: "Esta es información general para madres, padres y personas cuidadoras. Si te preocupa el desarrollo o los periodos de tu hijo o hija, habla con un médico o una enfermera.",
    },
    en: {
      title: "Talking with your child about periods",
      summary: "Children as young as 6 or 7 can follow a simple explanation of periods. Small, regular chats make it easier to cover the facts well before a first period arrives.",
      sections: [
        {
          heading: "Start early and keep talking",
          body: "Children as young as 6 or 7 can usually follow a simple explanation of periods. Rather than one big talk, have lots of small conversations and add detail as your child grows. Natural moments make it easier, such as a question about bodies or babies, or buying pads or tampons at the shop. Answer questions in a clear, direct way. If you do not know an answer, it is fine to say so and look it up together.",
        },
        {
          heading: "What to explain",
          body: "Explain that each month the lining of the womb (uterus) gets ready in case of a pregnancy. If there is no pregnancy, the lining comes away and leaves the body through the vagina as a period. A period usually lasts about 5 days, and the amount of blood is small, only a few tablespoons. Cramps are common, especially in the first days, and things like a heat pad can help.",
        },
        {
          heading: "Signs a first period is coming",
          body: "Most children get their first period at around age 12, but anywhere from 8 to 15 can be normal. Every body has its own timing. A first period usually comes about 2 years after breasts start to grow. Underarm and pubic hair are other signs. White or clear discharge in their underwear often starts 6 months to a year before a first period. If you have not talked yet, this is a good time.",
        },
        {
          heading: "Getting ready together",
          body: "Help your child put a pad or two in their school bag before their first period. Pads, tampons, menstrual cups and period underwear are all safe from the start, but many young people begin with pads because tampons and cups take practice. Let them know that if their period starts at school, a teacher or school nurse can help. Explain that periods are often irregular for the first couple of years, and that this is normal.",
        },
        {
          heading: "Include boys, and find what works",
          body: "Boys should learn about periods too, so include sons in these talks. If talking face to face feels awkward for either of you, reading a book or watching a video together can be an easier way in. Once periods start, writing down the dates, on a calendar or in Ciclo, can help your child learn their pattern and notice anything unusual.",
        },
        {
          heading: "When to see a doctor or nurse",
          body: "Book an appointment if your child is 15 and has not started their periods, or has not started within 3 years of breasts starting to grow. Also book one if your child shows signs of puberty, such as breast growth, before age 8, or has a period before 8. Also see a doctor or nurse if their periods are very heavy or still not regular after about 2 years. Severe cramps that ibuprofen does not help are another reason to go. Get urgent help if they are bleeding very heavily and feel dizzy or faint.",
        },
      ],
      notice: "This is general information for parents and carers. If you are worried about your child's development or periods, talk to a doctor or nurse.",
    },
  },
];
