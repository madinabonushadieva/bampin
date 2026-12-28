export interface Question { q: string; options?: string[]; correct?: number; placeholder?: string }
// correct: 0 dan sanaladi. placeholder bo'lsa, javob yozib kiritiladi.
export const questions: Question[] = [
  { q: 'Bizning tanishganimizga yaqinda necha yil bo‘ladi?', options: ['2 yil', '3 yil', '4 yil'], correct: 1 },
  { q: 'Pingvinchangizdan 1-marta nima sovg‘a olgansiz?', options: ['Soat va atir', 'Namoz uchun kitob, tasbehcha, mushkambar', 'Ko‘ylak va shokolad'], correct: 1 },
  { q: 'Siz pingvinchani tanishuvingizning 1-oylarida nima deb chaqirardingiz?', options: ['Uyqichi', 'Shirinlik', 'Malika'], correct: 0 },
  { q: 'Birinchi uchrashuvimiz qayerda bo‘lgan?', options: ['Chorsu bozorida', 'Amir Temur xiyobonida', 'Bodomzor metro bekatida'], correct: 2 },
  { q: 'Birinchi uchrashuvga kelmasdan qochib ketmoqchi bo‘lganingiz rost, to‘g‘rimi, xaxaxa?', options: ['Ha, kanewna, sani ko‘rib hayajonlanib tilimni yo‘qotishdan qo‘rqqanmanda', 'Yo‘q, umuman qo‘rqmaganman', 'Eslolmayman'], correct: 0 },
  { q: 'Sevgiliz sizni ruschada nima deb chaqiradi?', options: ['Котик мой', 'Любимый мой', 'Зайчик мой'], correct: 1 },
  { q: 'Pingvinchani sevasizmi? “Ha” deb to‘liq yozing.', placeholder: 'man sevgilimni jonimdan ortiq ko‘raman' },
];
export const greeting: string[] = [
  'Assalomu aleykum sevgilim yaxshimisiz, qonday endi nima gaplarrr',
  'Bratiwkam mani sogindizmuuuuuu, bilaman sogingansiz manday odamni soginmasdan bolarkanmuuu hihihihi',
  'chaqaloq bugun tugilibsizmuuuu',
  'qonday bunday natijalarga erishyapsiiiz???',
  'mua 😘',
  `Aslbegim, sevgilim, bembicham, mehribonim, nasibim, ashkim, jonim! Tug‘ilgan kuningiz muborak bo‘lsin! ❤️

Umringiz uzoq, rizqingiz ulug‘, qadamingiz qutlug‘ bo‘lsin. O‘qishlaringizda ham, ishlaringizda ham doimo omad va rivoj yor bo‘lsin. Qalbingizdagi barcha ezgu niyatlaringiz, orzu va maqsadlaringiz birin-ketin amalga oshsin. Hayotingiz doimo quvonchli lahzalar, unutilmas xotiralar va go‘zal insonlarga boy bo‘lsin.

Ota-onangiz sizning baxt-u kamolingizni, barcha yutuqlaringizni ko‘rib, uzoq yillar sog‘-salomat, qo‘sha qarib yurishsin. Hali ularni Haj va Umra safarlariga yuborish, duolarini olib, xizmatlarini qilish baxti nasib etsin. Ota-onangizning faxri, yaqinlaringizning quvonchi bo‘lib yuring.

Yaqinda bo‘lib o‘tishi kerak bo‘lgan imtihonlaringizdan ham yuzingiz yorug‘ bo‘lib, eng yaxshi natijalar bilan o‘tishingiz nasib qilsin. Qilgan mehnatlaringizning rohatini ko‘ring. Kelajakda o‘zingiz istagan, halol, yetuk va o‘z sohasining haqiqiy mutaxassisi bo‘lgan inson bo‘lib yetishing. Har doim o‘z o‘rningizni toping, hech qachon o‘zingizga bo‘lgan ishonchni yo‘qotmang.

Eng muhimi, qalbingizdagi mehr, samimiylik va go‘zal insoniy fazilatlaringiz hech qachon yo‘qolmasin. Alloh sizni har qanday yomonliklardan, ko‘zlardan, noxushliklardan asrasin. Yo‘llaringizni ochiq, ishlaringizni oson, qalbingizni xotirjam qilsin. Siz uchun xayrli bo‘lgan barcha narsalarni nasib etsin, xayrli bo‘lmaganlaridan esa uzoq qilsin.

Hamisha kulib yuring, chunki sizga kulish juda yarashadi. Ko‘zlaringizdan quvonch, yuzingizdan tabassum arimasin. Hech qachon o‘zingizni yolg‘iz his qilmang. Hayotingizda sizni qadrlaydigan, tushunadigan va chin dildan yaxshi ko‘radigan insonlar ko‘p bo‘lsin.

Bunday chiroyli tug‘ilgan kunlarni hali ko‘p-ko‘p nishonlang. Har bir yangi yoshingiz avvalgisidan ham go‘zal, barakali va mazmunli bo‘lsin.

Sog‘-salomat bo‘ling, kasal bo‘lmang! (Bordiyu kasal bo‘lsangiz, Alloh tezroq shifosini berib, tuzalib keting, hihihi 🥹❤️).

Yana bir bor tug‘ilgan kuningiz muborak bo‘lsin, mening qadrli insonim! Allohim sizga ikki dunyo saodatini, qalbingizga xotirjamlik va hayotingizga cheksiz baraka ato etsin. ❤️`,
  `Yana bir tilagim bor edi, o‘zimni ham unutib qo‘ymaylik-a? Hihihi. 🥹❤️

Ilohim, nasib qilib, menga hayrli yor bo‘ling. Hammaning roziligi, ota-onalarimizning duosi bilan bir kun kelib, halol nikohimiz ila birga bo‘lishimiz nasib etsin. Bir-birimizga halol, mehribon va vafodor juft bo‘laylik. Birga qarib, hayotning shirin-u achchiq kunlarini yelkama-yelka bosib o‘taylik.

Dardda ham, baxtda ham, sog‘likda ham, sinovlarda ham bir-birimizni yolg‘iz qoldirmaylik. Bir-birimizga suyanchiq, taskin, eng yaqin sirdosh va eng ishonchli inson bo‘laylik. Bir-birimizning borligimizga shukr qilib, mehrimizni, hurmatimizni va muhabbatimizni yillar o‘tgan sari yanada ko‘paytiraylik.

Ilohim, bir dasturxon atrofida, bir uyda, farzandlarimizning quvonchiga sherik bo‘lib, ota-onalarimizning duolarini olib, uzoq va mazmunli umr kechirish nasib qilsin. Bir-birimiz uchun bu dunyoda ham, oxiratda ham xayrli juft bo‘laylik.

Allohim, niyatlarimizni xayrli qilib, bizga birgalikdagi go‘zal taqdirni nasib etsin. Omin! ❤️`,
  'HAPPY BIRTHDAY BEMBICHAM!!! TUGILGAN KUNINGIZ MUBORAK BOLSIN',
  'I LOVE YOU BEMBICHAM^_^',
];
