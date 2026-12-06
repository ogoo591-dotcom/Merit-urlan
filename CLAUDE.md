@AGENTS.md
Энэ төслийн root хавтсанд CLAUDE.md файл үүсгэж, доорх мэдээллийг цэгцтэй бичиж хадгал. Одоо байгаа кодыг эхлээд судалж, бүтцийг нь ойлгосны дараа бич.

ТӨСЛИЙН ТУХАЙ:
Merit урлан — гар урлалын (crochet, amigurumi) бизнес. 5 жил Facebook групп ашиглан захиалга авч ирсэн, одоо үүнийгээ вэбсайт болгож байна. Зорилго: эзэн нь оролцохгүйгээр хүмүүс онлайнаар төлж, сургалт/схем авах, бараа захиалах, эзэн нь admin талаас захиалгыг удирдах.

ТЕХНОЛОГИ: Next.js 15 (App Router), TypeScript, Tailwind, Clerk (нэвтрэлт), Supabase (өгөгдлийн сан, storage), Vercel (deploy). Бүх UI текст монгол кириллээр.

5 ҮНДСЭН ХЭСЭГ:
1. Бидний тухай — Merit урлангийн түүх, 5 жилийн FB групп
2. Бүтээгдэхүүн — гараар хийсэн бэлэн бүтээгдэхүүн (Сүлжмэл бүтээгдэхүүн, Бэлгийн багц, Зүү ороосон бүтээл — доорх "АНГИЛЛЫН БҮТЭЦ"-ийг үз). Үнэ, үлдэгдэл тоо ширхэг. "Бэлэн байгаа" эсвэл "Захиалгаар хийнэ (X хоногт бэлэн)"
3. Материал — Хятад, Туркээс оруулж ирсэн утас (Синель утас г.м.), товч, зүү. Үнэ, үлдэгдэл
4. Сургалт — видео сургалтууд (жишээ: түлхүүрийн оосор хийх 5 хичээлтэй сургалт). 1-р хичээл үнэгүй, бусад нь худалдаж авсны дараа нээгдэнэ
5. Схем заавар — орчуулсан схемүүд (PDF). Худалдаж авсны дараа татаж авна

━━━ ТӨСЛИЙН БҮТЭЦ ━━━
```
app/                 ЗӨВХӨН route (page, layout, route.ts). Бизнес логик, actions.ts энд байхгүй.
  (auth)/            sign-in, sign-up, sso-callback (route group — URL өөрчлөгдөхгүй)
  (site)/            нийтийн сайт: layout = SiteHeader (шилжихэд remount хийгдэхгүй). Хуудсанд header/footer БҮҮ нэм.
    (main)/            layout = SiteFooter; бүх нийтийн хуудас энд. courses/[id]/learn нь (main)-аас гадна (footer-гүй).
server/              BACKEND бүхэлдээ (файл бүр "server-only"; actions.ts нь "use server")
  services/<модуль>/ catalog, courses, patterns, orders, payments, purchases, notifications, feedback, settings — ЗӨВХӨН бизнес логик, SQL байхгүй
    queries.ts         repository-оос уншаад types/-ийн хэлбэр рүү хөрвүүлнэ (RSC page шууд дуудна)
    service.ts         бизнесийн дүрэм + transaction (repository дуудна)
    actions.ts         хэрэглэгчийн server action (оролт шалгах → service)
    admin-actions.ts   админы server action — эхний мөр нь requireAdmin()
  repository/<сэдэв>/ DB-ийн бүх query. Нэг файл = нэг хүснэгт, нэр нь prefix-гүй kebab (md_product_image → catalog/product-image.ts).
                       Нарийн query: <хүснэгт>-<зорилго>.ts (catalog/product-search.ts); олширвол хавтас (catalog/product/).
                       Олон сэдэв хамарсан query → report/. Бизнесийн шийдвэр гаргахгүй; функц бүр tx-ийг заавал биш авна.
  db/                client.ts (getDb, Tx), columns.ts (нийтлэг багана)
    schema/            Drizzle хүснэгт сэдвээр: user, catalog, course, pattern, order, finance, access, notification, file
                       (index.ts нэгтгэнэ). Prefix: md_ үндсэн, fin_ санхүү, rl_ олон-олон холбоо,
                       enum_ кодтой холбоотой төрөл (id, code, name; код code-оор заана — enum_category_type).
                       Кодын тогтмол утга (enum_-ийн code, CHECK-тэй text багана) ҮРГЭЛЖ ТОМ үсэг + доогуур зураас
                       (HANDMADE, PRODUCT_IMAGE, READY, MADE_TO_ORDER) — жижиг үсгээр бичихгүй.
  payment-provider/  mock | qpay (QPay v2 invoice хэлбэртэй)
  telegram/          Bot API client (fetch): нэг удаагийн линк, ban/unban, channel шалгах. Webhook: app/api/telegram/webhook
  storage/           Supabase Storage: client.ts, images.ts (media bucket, public), pattern-files.ts (private bucket). Видео → Bunny Stream
                       Бүтэц: media/products/{productId}/{uuid}.webp, media/courses/{id}/{uuid}.webp, media/patterns/{id}/cover/…,
                       private/patterns/{id}/{uuid}.pdf. DB-д bucket доторх зам, уншихдаа publicImageUrl → URL ("/…" = public/ хуучин зураг).
                       Файлын зам = md_file (type_id → enum_file_type: PRODUCT_IMAGE, COURSE_COVER, COURSE_IMAGE, PATTERN_COVER,
                       PATTERN_FILE; product_id | course_id | pattern_id-ийн яг нэг нь, эзэмшигч устахад cascade). Бараа, сургалтын
                       зураг (сургалт: эхний зураг COURSE_COVER, бусад COURSE_IMAGE). md_course.cover_image, md_course_image хуучин —
                       устгах migration хүлээгдэж байна. Схемийн cover_image, file_path-ийг Storage-ийн ажлаар шилжүүлнэ.
                       Upload: browser багасгаж (webp, 1600px) signed URL руу шууд — сервераар дамжихгүй. Хассан зургийг захиалгад
                       ашиглагдаагүй бол устгана; soft delete хийсэн барааны зураг үлдэнэ.
  mock/              .mock-db/db.json сан — DB руу шилжсэний дараа устгана
  auth.ts, admin-access.ts, env.ts, listing.ts
types/<модуль>.ts    client + server-ийн дундын төрөл, label, жижиг pure функц. server/-ээс юу ч import хийхгүй.
features/<хэсэг>/    FRONTEND: components/*.tsx + хэсгийн туслах .ts (home, about, catalog, courses, patterns,
                     cart, checkout, saved, account, notifications, feedback, auth, admin)
components/          дундын UI: ui/ (ЗӨВХӨН shadcn — npx shadcn add-аар нэмж, өнгө/хэмжээг сайтад тааруулна), common/ (өөрсдийн дундын
                     компонент, ui/-г ашиглана: form-submit-button, confirm-dialog, data-table/), layout/ (header, footer, drawer), providers/
                     Админы хүснэгт = common/data-table (TanStack Table v9, сервер талд): page.tsx parseTableQuery (lib/table-query.ts) →
                     service getAdminX(query) → repository listXPage (sort whitelist, likeContains, limit/offset + $count) →
                     features/admin/components/x-table.tsx ("use client", багана). Төлөв бүгд URL-д (page, size, sort, q + таб).
hooks/               дундын client hook
lib/                 client + server дундын туслахууд: format, redirect, site-config, navigation, content/, local-store
db/migrations/       drizzle-kit-ийн гаралт (db:generate → db:migrate). Storage bucket-ийн SQL ч энд (custom migration)
scripts/             db-check.ts, db-seed.ts (mock → DB)
```
Хилийн дүрэм:
- app/ нь server/services/*-ийн queries, actions-ийг дуудна; DB/mock-д шууд хандахгүй.
- Client компонент server/-ээс зөвхөн actions.ts, admin-actions.ts-ийг import хийнэ; төрлийг types/-ээс авна.
- getDb() болон server/db/schema-г ЗӨВХӨН server/repository/* import хийнэ. services/* DB-д зөвхөн repository-оор хандана
  (өөр сэдвийн repository-г шууд дуудаж болно); app/, features/ repository-д хандахгүй.
- Олон хүснэгт өөрчлөх үйлдэл (төлбөр баталгаажуулах г.м.) service дотор нэг db.transaction-д, repository-д tx дамжуулна.
- Модуль хооронд зөвхөн service/queries-ийг дуудна (actions-ийг биш). Хамаарал: payments → orders, purchases, notifications.
- features/* бие биенийхээ компонентыг хэрэглэж болно, гэхдээ тойрог үүсгэхгүй.
- components/ui, components/common нь features/-ээс import хийхгүй. components/layout, components/providers (app shell) хийж болно.

━━━ АДМИН ХУУДАСНЫ БҮТЭЦ (шинэ/засах route бүр үүнийг баримтална; жишээ: /admin/categories) ━━━
- Layout: app/admin/layout.tsx (header + бүлэгтэй sidebar + breadcrumb, контент дотроо scroll). Шинэ route-ийг
  features/admin/navigation.ts-ийн adminNavGroups-д нэмнэ — sidebar, breadcrumb хоёулаа тэндээс уншина.
- Хуудас дээрээс доош: PageHeader (гарчиг + 1 мөр тайлбар; товчнууд баруун дээд, гарчигтай нэг түвшинд — үндсэн товч
  хамгийн баруун талд, туслах нь outline-аар зүүн талд) → таб (pill Link, төлөв URL-д ?type=) → контентын карт (cardClass).
- Жагсаалт: олон мөртэй бол common/data-table (сервер талд page/size/sort/q URL-д, PAGE_SIZES 20/50/100).
  Цөөн, мод бүтэцтэй (ангилал г.м.) бол хуудаслалтгүй мод. Эрэмбэлэх ↑↓ товч хэрэгтэй гэж хэлээгүй бол нэмэхгүй.
- Мөрийн үйлдэл: нэг «⋯» DropdownMenu (Засах, …, тусгаарлагч, Устгах = destructive). Устгах боломжгүй бол item
  disabled + шалтгааныг доор нь DropdownMenuLabel-аар (DropdownMenuGroup дотор — Base UI шаарддаг). Төлөв (Идэвхтэй/
  Нуусан) нь badge, солих нь цэснээс. Ашиглагдаж буй (FK restrict) мөрийг устгахгүй — нууна.
- Диалог: header доор, footer (товчнууд)-ийн дээр үргэлж цонхны бүтэн өргөнтэй зураас — DialogHeader
  className={dialogHeaderClass}, DialogFooter className={dialogFooterClass} (features/admin/components/ui.tsx).
  Гарчгийн доор тайлбар текст (DialogDescription) бичихгүй. Баруун дээд ✕ байгаа цонхонд «Болих» товч давхардуулахгүй.
  Үл хамаарах: ConfirmDialog — асуулт («…-г устгах уу?») нь гол агуулга, ✕ байхгүй тул «Болих» үлдэнэ.
  Цэснээс нээх цонхыг open/onOpenChange-ээр (trigger-гүй), цэснээс гадна render хийнэ.
- Маягтын сонголт: components/common/dropdown-select.tsx (shadcn DropdownMenu, утга нь hidden input) — native <select>
  эсвэл shadcn Select биш.
- Маягтын алдаа (бүх сайтад): хөтчийн «Please fill out this field» бөмбөлөг харуулахгүй — талбарын доор монгол текст.
  const { errors, formProps } = useFormValidation() (hooks/use-form-validation.ts) → <form {...formProps}>, талбарт
  aria-invalid={!!errors.<name>} + <FieldError message={errors.<name>} /> (components/common/field-error.tsx).
  required/min/maxLength шалгалт хэвээр (зөвхөн харуулах арга солигдоно). Серверийн ерөнхий алдаа — дээд талд Notice.
- UI текст хэмнэлттэй: хуудас, цонх, талбарын доор тайлбар/зөвлөгөө бичихгүй (зайлшгүй анхааруулгаас бусад).
- Жагсаалттай route бүрт loading.tsx skeleton — хуудасны бүтэцтэй ижил (гарчиг, таб, мөрүүд).

MOCK ГОРИМ (одоогийн шат):
- Бүх өгөгдлийг server/services/<модуль>/ доторх функцуудаар (queries.ts, service.ts) дамжуулж ав (getProducts(), getCourses(), createOrder() г.м.). Одоогоор эдгээр функц server/mock/ (.mock-db/db.json) өгөгдлийг ашиглана. Дараа нь зөвхөн эдгээр функцын дотор талыг Supabase руу солиход бүх сайт ажилладаг байх ёстой.
- Төлбөр: ДАНСААР ШИЛЖҮҮЛЭХ + АДМИН БАТАЛГААЖУУЛАХ (QPay merchant гэрээ хийгдэх хүртэл). Урсгалын тайлбар: types/payments.ts.
  Бараа/материал (сагс → checkout), сургалт, схем бүгд нэг урсгалтай:
  1) "Төлөх" → features/checkout/components/bank-transfer-dialog.tsx: данс, дүн, гүйлгээний утга MU-XXXXXX.
     Данс = fin_bank_account (админ /admin/settings «Тохиргоо»; ганц идэвхтэй, partial unique index). Root layout getBankAccount()
     (unstable_cache, tag "bank-account" — admin-actions revalidateTag) → BankAccountProvider/useBankAccount (client), footer шууд.
     Идэвхтэй данс байхгүй бол төлбөрийн цонх товчгүй, service ч хорино. fin_payment.bank_account_id = шилжүүлэх үеийн данс
     (админы хүснэгтэд кодын доор). Төлбөрт ашиглагдсан эсвэл идэвхтэй дансыг устгахгүй.
  2) "Төлбөр шилжүүлсэн" → хүлээгдэж буй төлбөр (server/services/payments/service.ts → createPayment) + админд мэдэгдэл. Барааны захиалга үүсч үлдэгдэл нөөцлөгдөнө (payment.status "pending").
  3) Админ /admin/payments-д банкны хуулгатай тулгаад "Баталгаажуулах" → захиалга төлөгдсөн, сургалт/схем нээгдэнэ, хэрэглэгчид мэдэгдэл.
     "Татгалзах" → захиалгын үлдэгдэл буцна, хэрэглэгчид мэдэгдэл.
  QPay холбоход 2-р алхмыг QPay invoice + callback-аар сольж, approvePayment()-ийг callback-аас дуудна.
- Мэдэгдэл mock: сайт доторх мэдэгдлийн жагсаалт + console.log. Дараа нь имэйл/Telegram руу солино.
- Mock өгөгдөл хадгалахдаа localStorage ашиглаж болно, ингэвэл admin өөрчлөлт хийхэд хэрэглэгч талд харагдана.

ДҮРЭМ:
- Одоо байгаа дизайны өнгө, лого, загварыг хадгал.
- Нууц түлхүүрийг кодонд бүү бич, зөвхөн .env.local.
- Ажил бүрийн төгсгөлд npm run build ажиллуулж алдаагүй эсэхийг шалга.
Merit урлан даалин урлаж зардаг, мөн даалин хийх сургалт заадаг. Үүнийг сайтад нэм. Эхлээд CLAUDE.md файлд энэ мэдээллийг нэм.

БҮТЭЭГДЭХҮҮН — "Даалин" ангилал:
1. server/mock/products.ts-д type: "product", ангилал: "Даалин" гэсэн 4–6 mock бараа нэм (зургийн линкийг дараа нь би Cloudinary-аас оруулна, одоохондоо placeholder).
2. Даалин бэлэн байгаа эсвэл захиалгаар хийгддэг байж болно. Захиалгаар хийх үед хэрэглэгч дараах зүйлсийг сонгож болдог байх:
   - Даавууны өнгө (сонголтоор)
   - Хээ угалзны загвар (зурагтай сонголт)
   - Хэмжээ (жижиг / дунд / том, үнэ нь хэмжээнээс хамаарна)
   - Нэр эсвэл бичээс хатгуулах (заавал биш, +X₮)
   - Тэмдэглэл
   Эдгээр сонголт сагс, захиалга болон admin-ийн захиалгын дэлгэрэнгүйд харагдах ёстой.
3. Даалин бэлэг болгоход тохиромжтой тул бүтээгдэхүүний хуудсанд "Бэлгийн боодолтой" сонголт нэм (+X₮).

СУРГАЛТ — "Даалин урлал":
1. server/mock/courses.ts-д "Даалин урлах анхан шат" сургалтыг нэм: 5–6 хичээл (жишээ нь: 1. Даалингийн түүх ба материал — үнэгүй, 2. Хэв гаргах ба эсгэх, 3. Хээ угалз хатгах, 4. Оёх, угсрах, 5. Чимэглэл ба өнгөлгөө).
2. Сургалтын хуудсанд "Шаардлагатай материал" хэсэг нэм. Тэнд Материал хэсгийн бараануудтай холбоос байх ба "Бүх материалыг сагсанд нэмэх" товч байна.
3. Сургалтын ангилал: Crochet / Amigurumi / Даалин. Сургалтын жагсаалтын хуудсанд ангиллаар шүүх боломж нэм.

НАВБАР: (хуучирсан — "Даалин" нь одоо "Зүү ороосон бүтээл"-ийн дэд ангилал. Доорх "АНГИЛЛЫН БҮТЭЦ"-ийг баримтал.)
- Нүүр хуудсанд даалинг онцолсон тусдаа хэсэг (banner) нэм. Монгол уламжлалт хэв маягтай байх ч сайтын одоогийн өнгө, загвартай нийцсэн байх ёстой.

Дуусаад npm run build ажиллуулж шалга.

━━━ АНГИЛЛЫН БҮТЭЦ ("☰ Бүгд" drawer, утас + компьютер) ━━━
Эх сурвалж: md_category (2 түвшин, position, is_active, origin_id) — админ /admin/categories-оос удирдана. Кодонд ангилал бичихгүй.
Гарал үүсэл: md_origin (Хятад, Турк …; position = drawer-ийн дараалал) — Материал табын «Шинэ гарал үүсэл», чипийн ⋯ цэс.
md_category.origin_id, md_product.origin_id → md_origin (restrict). Барааных: дэд ангиллынх → эцэг ангиллынх → формд гараар. URL ?origin=<id>.
Брэнд: md_brand (гар урлал, материал хоёуланд) — /admin/categories-ийн хоёр табд «Шинэ брэнд», чипийн ⋯ цэс. Барааны формд
сонголт (бичиж үүсгэхгүй), нэр том жижиг үсэг ялгалгүй давхардахгүй. Нуусан брэнд дэлгүүрт (карт, шүүлтүүр) гарахгүй.
md_product.brand_id нь set null тул ашиглагдаж буй брэндийг service хорино — устгахгүй, нууна.

━━━ МАТЕРИАЛЫН ӨНГӨ (ХУВИЛБАР) ━━━
- md_color (нэр, hex, position) — /admin/categories Материал табын «Шинэ өнгө», чипийн ⋯ цэс. Нуусан өнгө = дэлгүүрийн шүүлтүүрт гарахгүй.
- md_product_variant (product, color, number = брэндийн дугаар #55, stock) — зөвхөн материалд, нэг бараанд өнгө давхардахгүй.
  Үнэ барааных. Хувилбартай бараанд md_product.stock = нийлбэр (productRepo.syncStockFromVariants — хасах/нэмэх бүрийн дараа).
  Хувилбаргүй бараа (гар урлал, хайч г.м.) md_product.stock-оор хэвээр.
- Барааны форм: «Өнгө» мөрүүд (variantColorId/variantNumber/variantStock), байвал нийт үлдэгдэл засагдахгүй. Хадгалахад өнгөөр
  тааруулж update/insert/delete (variant_id хадгалагдана). Хүснэгтийн inline үлдэгдэл өнгөтэй бараанд байхгүй.
- Сагс: slug = cartLineKey(productId, variantId) (types/orders.ts), мөрөнд productId, variantId, colorName. CartInput { id, variantId?, quantity }.
  validateCart: өнгөтэй бараа бол variantId заавал, үлдэгдэл хувилбарынх. Захиалгын мөрөнд variant_id + color_name (хуулбар).
  Төлбөр татгалзвал хувилбарын үлдэгдэл буцна (өнгө устсан бол барааных, дараа нь нийлбэрийг дахин тооцно).
- Дэлгүүр: дэлгэрэнгүйд өнгөний дугуй (анхдагч = үлдэгдэлтэй эхнийх), картанд дугуйнууд, шуурхай нэмэх → өнгө сонгох хуудас,
  /materials «Өнгө» шүүлтүүр (?color=<md_color.id>). Өнгө бүрийн зураг — дараагийн шат (md_file-д variant_id нэмнэ).
Drawer: getDrawerCategories() → lib/navigation.ts catalogCards() (дүрс/limit нь cardStyle-д ангиллын нэрээр).
Барааны форм: төрөл нь хуудасны ?type (засахад барааных), нэг «Ангилал» dropdown — дээд ангилал бүлгийн гарчиг, дэд ангилалтай бол
зөвхөн дэд ангилал сонгогдоно (service ч шалгана). Бараа дэд ангилалтай дээд ангилалд шууд оноогдохгүй.
URL-д ангиллын id: /handmade?category=<id> (дээд эсвэл дэд ангилал, slug байхгүй). Шүүлт StoreProduct.categoryId / topCategoryId-аар,
category/subcategory нэр нь зөвхөн дэлгэцэнд. CatalogView id-г идэвхтэй модноос хайна (features/catalog/category-params.ts) — буруу/нуусан бол бүх бараа.
Нэг түвшинд ангиллын нэр давхардахгүй (DB unique).
Барааны id = uuid (md_product.id, DB gen_random_uuid; шинэ барааных зургийн хавтсанд хэрэгтэй тул сервер newProductId()-оор
урьдчилан үүсгэнэ). Админд ID талбар байхгүй. URL /handmade/<uuid>. Хуучин slug id (сагс, хадгалсан) ирвэл repository isUuid-ээр шүүнэ.
Нуусан ангилал (эсвэл эцэг нь нуусан): бараа нь жагсаалт, хайлтад гарахгүй, шууд линк ажиллана. Анхны ангилал: scripts/db-seed.ts.
Drawer-ийн карт: гарчиг дээр дарахад тухайн ангиллын бүх бараа, гарчгийн доорх жижиг дэд жагсаалтын зүйл (доошоо цуварсан) дээр дарахад зөвхөн тэр дэд ангилал.
"Бүгдийг харах" товч хэсэг бүрт байна.

1. Бүтээгдэхүүн (/products)
   • Сүлжмэл бүтээгдэхүүн (suljmel) — дэд: Тоглоом (togloom), Бусад (busad)
   • Бэлгийн багц (belgiin-bagts)
   • Зүү ороосон бүтээл (zuu-oroosen) — дэд: Хавтага (khavtaga), Даалин (daalin), Бүс (bus)
   • Захиалгаар хийлгэх — хуудас биш: "Чат руу шилжих үү?" цонх (components/common/messenger-confirm-dialog.tsx) → "Тийм" бол Messenger шинэ таб.
2. Материал (/materials)
   • Нэхмэлийн утас — drawer-т "Турк утас", "Хятад утас" (→ ?category=<id>&origin=<id>).
     Брэнд/төрөл нь дэд ангилал, гарал үүслээр (md_category.origin_id) бүлэглэнэ:
       Хятад утас: Навчтай, Combed cotton, Буржгар, Хамбан, Suide cotton
       Турк утас: Alize, Wolans
   • Туслах материал (tuslah) — дэд: Дэгээ зүү, Дүүргэгч, Сүлжмэлийн зүү, Нүд хамар, Товч, Синель утас, Цүнхний материал, Хэрэгсэл.
     Drawer-т эхний 2-ыг харуулж, үлдсэнийг "+N" (cardStyle-ийн limit) болгоно.
3. Сургалт (/courses) — ангилалгүй, түвшингүй (анхан/дунд/ахисан гэж ангилахгүй). 3 сургалтын багц (server/mock/courses.ts):
   Хүүхдийн багц (kids-set), Шинэ жилийн багц (new-year-set), Ороолт малгайны багц (scarf-hat-set). Drawer-т бүх сургалт жагсаалтаар (нүүр зураг, нэр, хичээлийн тоо, үнэ, "1-р хичээл үнэгүй"),
   өгөгдлийг server/services/courses/actions.ts → getDrawerCourses() server action-оор уншина. /courses хуудасны зүүн самбарт "Ангиллууд" нь 3 багцын нэр (?package=<id>), түвшний шүүлтүүргүй.
   Сайт дээр зөвхөн үнэгүй хичээл (видео). Төлбөртэй хичээлүүд сургалт бүрийн Telegram channel-д: нэр нь client руу дамжихгүй
   («+N хичээл Telegram-д»), getCourseTelegramAccess() зөвхөн худалдаж авсан хэрэглэгчид өгнө. Хичээл бүр «Үнэгүй» тэмдэгтэй, идэвхгүй
   болгож болно. Шинэ сургалтын id = uuid (хуучин slug хэвээр).
   Telegram бот: md_course.telegram_chat_id (-100…) байвал «Telegram-д нэгдэх» дарах бүрд joinCourseTelegram → бот 1 хүн, 15 минутын линк
   (md_telegram_invite; ашиглагдаагүй бол дахин өгнө, өдөрт 3). Webhook chat_member: манай линкээр орсон бол Telegram ID-г хадгална,
   өөрөө өөр линкээр орсныг гаргана (админ гараар нэмсэнд хүрэхгүй). /admin/courses/[id]/members: төлөв, «Хасах» (ban), «Сэргээх».
   chat_id хоосон бол хуучин тогтмол md_course.telegram_url. Webhook тохируулах: npm run telegram:webhook -- set <url> (dev-д Vercel bypass).
4. Схем заавар
   • Үнэгүй схем (/patterns?access=free, price = 0) — зурагтай grid; дарахад орчуулсан схем шууд нээгдэнэ (/patterns/[id]/view).
   • Төлбөртэй схем (/patterns?access=paid) — зурагтай grid; дарахад дэлгэрэнгүй → mock QPay → төлсний дараа /patterns/[id]/view автоматаар нээгдэнэ,
     мөн "PDF татах" + "Онлайнаар нээж харах" товч. Файлыг /api/patterns/[id]/download сервер талаас олгоно (төлбөртэйг зөвхөн худалдаж авсан хэрэглэгчид).

Холбоо барих: md_site_setting (ганц мөр: утас, хаяг, facebook_url, instagram_url) — админ /admin/settings «Холбоо барих». Server getSiteSettings(),
client useSiteSettings(); хоосон талбарын товч гарахгүй. Messenger талбаргүй: chatUrl/messengerUrl (types/settings.ts) = m.me/<Facebook хуудасны нэр>.
Хүргэлт: УБ (дүүрэг, хороо, цэг lat/lng заавал) + орон нутаг (аймаг, сум/хот, хаяг; цэггүй). Төлбөр бүсээр md_delivery_fee (админ
/admin/settings?tab=delivery; жагсаалт types/users deliveryAreas = districts + aimags, идэвхгүй = хаалттай). Аймгийг «<нэр> аймаг» гэж хадгална
(Сүхбаатар дүүрэгтэй давхцахгүй), isAimag()-аар таньж khoroo = сум. Аймагт fee null (хоосон/0) = унаагаар: захиалгад 0₮, «унааны хөлсийг хүлээн
авагч төлнө» (BUS_DELIVERY_NOTE; захиалгад isBusDelivery = аймаг + fee 0). Client-д getDeliveryFees() (cache, tag delivery-fees) →
isDeliveryOpen / deliveryChargeFor; createOrder transaction дотор DB-ээс дахин уншина → md_order.delivery_fee, total = бараа + хүргэлт.
