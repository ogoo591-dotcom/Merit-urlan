// Mock өгөгдлийг (server/mock) болон анхны ангиллыг хоосон DB рүү хуулна. Ажиллуулах: npm run db:seed
// Бараа аль хэдийн байвал юу ч хийхгүй. Бүгд нэг transaction-д — алдаа гарвал юу ч бичигдэхгүй.
import Module from "node:module";
import { randomUUID } from "node:crypto";

// server/ файлууд "server-only" import хийдэг (Next-ээс гадна алдаа шиддэг) — скриптэд хоосон модулиар орлуулна.
const loader = Module as unknown as { _load: (request: string, ...rest: unknown[]) => unknown };
const originalLoad = loader._load;
loader._load = (request, ...rest) => (request === "server-only" ? {} : originalLoad(request, ...rest));

type SeedSub = { name: string; origin?: string };

// Анхны гарал үүсэл (md_origin), drawer-ийн дарааллаар.
const seedOrigins = ["Турк", "Хятад"];
// Материалын өнгөний анхны палитр (md_color). Mock утасны нэрийн «— Өнгө» хэсэг эдгээртэй тааруулж хувилбар болно.
const seedColors = [
  { name: "Улаан", hex: "#D9473F" },
  { name: "Ягаан", hex: "#EE9AB4" },
  { name: "Улбар шар", hex: "#F08A3E" },
  { name: "Шар", hex: "#F3CF4A" },
  { name: "Ногоон", hex: "#5DAA66" },
  { name: "Цэнхэр", hex: "#6BB4E3" },
  { name: "Нил ягаан", hex: "#A78BD0" },
  { name: "Бор", hex: "#9A6644" },
  { name: "Шаргал", hex: "#E7D3B6" },
  { name: "Цагаан", hex: "#FFFFFF" },
  { name: "Саарал", hex: "#A3A3A6" },
  { name: "Хар", hex: "#2F2A2B" },
];
type SeedCategory = { name: string; subs: SeedSub[] };

// Анхны ангилал (дараа нь /admin/categories-оос удирдана). Prod-д лавлах өгөгдлийг тусад нь оруулна.
const seedCategories: Record<"HANDMADE" | "MATERIAL", SeedCategory[]> = {
  HANDMADE: [
    { name: "Сүлжмэл бүтээгдэхүүн", subs: [{ name: "Тоглоом" }, { name: "Бусад" }] },
    { name: "Бэлгийн багц", subs: [] },
    {
      name: "Зүү ороосон бүтээл",
      subs: [
        { name: "Хавтага" },
        { name: "Даалин" },
        { name: "Бүс" },
      ],
    },
  ],
  MATERIAL: [
    {
      name: "Нэхмэлийн утас",
      subs: [
        { name: "Навчтай", origin: "Хятад" },
        { name: "Combed cotton", origin: "Хятад" },
        { name: "Буржгар", origin: "Хятад" },
        { name: "Хамбан", origin: "Хятад" },
        { name: "Suide cotton", origin: "Хятад" },
        { name: "Alize", origin: "Турк" },
        { name: "Wolans", origin: "Турк" },
      ],
    },
    {
      name: "Туслах материал",
      subs: [
        { name: "Дэгээ зүү" },
        { name: "Дүүргэгч" },
        { name: "Сүлжмэлийн зүү" },
        { name: "Нүд, хамар" },
        { name: "Товч" },
        { name: "Синель утас" },
        { name: "Цүнхний материал" },
        { name: "Хэрэгсэл" },
      ],
    },
  ],
};

async function main() {
  process.loadEnvFile(".env.local");

  const { getDb } = await import("@/server/db/client");
  const { mockProducts } = await import("@/server/mock/products");
  const { mockCourses } = await import("@/server/mock/courses");
  const { mockPatterns } = await import("@/server/mock/patterns");
  const galleryImages = (await import("@/lib/content/gallery-images.json")).default;
  const brand = await import("@/server/repository/catalog/brand");
  const categoryType = await import("@/server/repository/catalog/category-type");
  const category = await import("@/server/repository/catalog/category");
  const origin = await import("@/server/repository/catalog/origin");
  const color = await import("@/server/repository/catalog/color");
  const variant = await import("@/server/repository/catalog/product-variant");
  const product = await import("@/server/repository/catalog/product");
  const file = await import("@/server/repository/file/file");
  const fileType = await import("@/server/repository/file/file-type");
  const course = await import("@/server/repository/course/course");
  const courseOutcome = await import("@/server/repository/course/course-outcome");
  const courseTopic = await import("@/server/repository/course/course-topic");
  const lesson = await import("@/server/repository/course/lesson");
  const pattern = await import("@/server/repository/pattern/pattern");
  const patternMaterial = await import("@/server/repository/pattern/pattern-material");

  const db = getDb();
  // Өнгөний палитр бараанаас үл хамааран (байхгүй нэрийг л) нэмэгдэнэ.
  const existingColors = await color.listColors(db);
  const newColors = seedColors
    .map((item, position) => ({ ...item, position }))
    .filter((item) => !existingColors.some((row) => row.name === item.name));
  await color.insertColors(newColors, db);
  if (newColors.length) console.log(`✓ ${newColors.length} өнгө нэмлээ.`);

  const existing = await product.countProducts(db);
  if (existing > 0) {
    console.log(`DB-д ${existing} бараа аль хэдийн байна — seed алгаслаа.`);
    return;
  }

  // Жагсаалтын дараалал mock-ийнхтэй ижил байхаар created_at-ийг секундээр зөрүүлнэ (бараа: шинэ нь эхэнд, сургалт: хуучин нь эхэнд).
  const base = Date.now();
  const at = (offsetSeconds: number) => new Date(base + offsetSeconds * 1000);

  const seeded = await db.transaction(async (tx) => {
    const brandNames = [...new Set(mockProducts.map((item) => item.brand).filter((name): name is string => !!name))];
    // Өмнө орсон брэнд, гарал үүслийг нэрээр нь дахин ашиглана.
    const existingBrands = await brand.listBrands(tx);
    const newBrands = brandNames.filter((name) => !existingBrands.some((row) => row.name === name));
    const brandIds = new Map([...existingBrands, ...(await brand.insertBrands(newBrands.map((name) => ({ name })), tx))].map((row) => [row.name, row.id]));

    // Ангилал: "<type>|<нэр>" ба "<type>|<нэр>|<дэд нэр>" → id
    const existingOrigins = await origin.listOrigins(tx);
    const newOrigins = seedOrigins
      .map((name, position) => ({ name, position }))
      .filter((item) => !existingOrigins.some((row) => row.name === item.name));
    const originIds = new Map([...existingOrigins, ...(await origin.insertOrigins(newOrigins, tx))].map((row) => [row.name, row.id]));
    const originIdOf = (name?: string) => {
      if (!name) return null;
      const id = originIds.get(name);
      if (!id) throw new Error(`Гарал үүсэл олдсонгүй: ${name}`);
      return id;
    };

    // enum_category_type-ийн мөрүүдийг migration (0004) оруулсан.
    const types = await categoryType.listCategoryTypes(tx);
    if (types.length === 0) throw new Error("enum_category_type хоосон — db:migrate ажиллуулна уу.");
    const categoryIds = new Map<string, string>();
    for (const { id: typeId, code: type } of types) {
      for (const [position, top] of seedCategories[type].entries()) {
        const [parent] = await category.insertCategories([{ typeId, name: top.name, position }], tx);
        categoryIds.set(`${type}|${top.name}`, parent.id);
        const children = await category.insertCategories(
          top.subs.map((sub, index) => ({ typeId, parentId: parent.id, name: sub.name, originId: originIdOf(sub.origin), position: index })),
          tx,
        );
        for (const child of children) categoryIds.set(`${type}|${top.name}|${child.name}`, child.id);
      }
    }

    // «Навчтай утас — Ногоон», «… — Ягаан» гэх мэт материалыг нэг бараа + өнгөний хувилбар болгож бүлэглэнэ.
    const colorIds = new Map((await color.listColors(tx)).map((row) => [row.name, row.id]));
    type MockProduct = (typeof mockProducts)[number];
    const groups: Array<{ key: string; item: MockProduct; name: string; members: Array<{ item: MockProduct; color: string }> }> = [];
    for (const item of mockProducts) {
      const match = item.type === "MATERIAL" ? item.name.match(/^(.+?) — (.+)$/) : null;
      if (!match || !colorIds.has(match[2])) {
        groups.push({ key: item.id, item, name: item.name, members: [] });
        continue;
      }
      const key = [item.category, item.subcategory, item.brand, match[1]].join("|");
      const group = groups.find((entry) => entry.key === key);
      if (group) group.members.push({ item, color: match[2] });
      else groups.push({ key, item, name: match[1], members: [{ item, color: match[2] }] });
    }

    // md_product.id = uuid: mock-ийн id (navchtai-green г.м.) → шинэ uuid (бүлгийн гишүүд нэг uuid); зураг, схемийн материал үүгээр холбогдоно.
    const productIds = new Map<string, string>();
    for (const group of groups) {
      const id = randomUUID();
      for (const item of [group.item, ...group.members.map((member) => member.item)]) productIds.set(item.id, id);
    }
    const productIdOf = (mockId: string) => productIds.get(mockId)!;

    await product.insertProducts(
      groups.map(({ item, name, members }, index) => {
        const key = item.subcategory ? `${item.type}|${item.category}|${item.subcategory}` : `${item.type}|${item.category}`;
        const categoryId = categoryIds.get(key);
        if (!categoryId) throw new Error(`Ангилал олдсонгүй: ${key} (${item.id})`);
        return {
          id: productIdOf(item.id),
          categoryId,
          brandId: item.brand ? brandIds.get(item.brand) : null,
          name,
          description: item.description,
          price: item.price,
          stock: members.length ? members.reduce((sum, member) => sum + member.item.stock, 0) : item.stock,
          availability: item.availability,
          leadDays: item.leadDays ?? null,
          originId: originIdOf(item.origin),
          createdAt: at(-index),
        };
      }),
      tx,
    );
    // enum_file_type-ийн мөрүүдийг migration оруулсан.
    const productImageType = await fileType.findFileTypeId("PRODUCT_IMAGE", tx);
    if (!productImageType) throw new Error("enum_file_type-д PRODUCT_IMAGE алга — db:migrate ажиллуулна уу.");
    await file.insertFiles(
      groups.flatMap(({ item, members }) =>
        [...new Set([...item.images, ...members.flatMap((member) => member.item.images)])].map((path, position) => ({
          typeId: productImageType,
          productId: productIdOf(item.id),
          path,
          position,
        })),
      ),
      tx,
    );
    await variant.insertVariants(
      groups.flatMap(({ item, members }) =>
        members.map((member, position) => ({ productId: productIdOf(item.id), colorId: colorIds.get(member.color)!, stock: member.item.stock, position })),
      ),
      tx,
    );

    // Сургалтын зураг server/mock/db.ts-тэй ижлээр gallery-images.json-оос олдоно.
    const coverFor = (source: string) => galleryImages.find((image) => image.source === source)?.src ?? "/Hero.jpg";
    // Өмнө орсон сургалт, схемийг дахин оруулахгүй (алгасна).
    const existingCourses = new Set((await course.listCourses(tx)).map((row) => row.id));
    const newCourses = mockCourses.filter((item) => !existingCourses.has(item.id));
    await course.insertCourses(
      newCourses.map((item, index) => ({
        id: item.id,
        title: item.title,
        description: item.description,
        price: item.price,
        level: item.level,
        totalDuration: item.totalDuration,
        createdAt: at(index),
      })),
      tx,
    );
    const courseCoverType = await fileType.findFileTypeId("COURSE_COVER", tx);
    const courseImageType = await fileType.findFileTypeId("COURSE_IMAGE", tx);
    if (!courseCoverType || !courseImageType) throw new Error("enum_file_type-д COURSE_COVER/COURSE_IMAGE алга — db:migrate ажиллуулна уу.");
    await file.insertFiles(
      newCourses.flatMap((item) => [
        { typeId: courseCoverType, courseId: item.id, path: coverFor(item.coverSource), position: 0 },
        ...(item.gallerySources ?? []).map((source, position) => ({ typeId: courseImageType, courseId: item.id, path: coverFor(source), position })),
      ]),
      tx,
    );
    await courseOutcome.insertCourseOutcomes(
      newCourses.flatMap((item) => item.outcomes.map((content, position) => ({ courseId: item.id, content, position }))),
      tx,
    );
    await courseTopic.insertCourseTopics(
      newCourses.flatMap((item) => item.topics.map((topic) => ({ courseId: item.id, topic }))),
      tx,
    );
    await lesson.insertLessons(
      newCourses.flatMap((item) =>
        item.lessons.map((entry, index) => ({
          courseId: item.id,
          position: index + 1,
          title: entry.title,
          duration: entry.duration,
          isFree: entry.isFree,
          videoUrl: entry.videoUrl,
        })),
      ),
      tx,
    );

    const existingPatterns = new Set((await pattern.listPatterns(tx)).map((row) => row.id));
    await pattern.insertPatterns(
      mockPatterns.filter((item) => !existingPatterns.has(item.id)).map((item) => ({
        id: item.id,
        name: item.name,
        description: item.description,
        price: item.price,
        coverImage: item.coverImage,
        type: item.type,
        level: item.level,
        size: item.size,
        sourceLanguage: item.sourceLanguage,
        credit: item.credit ?? null,
        filePath: item.filePath,
        createdAt: new Date(item.createdAt),
      })),
      tx,
    );
    // Байгаа схемийн материалыг шинэ барааны id-тай холбохоор дахин оруулна.
    for (const item of mockPatterns) if (existingPatterns.has(item.id)) await patternMaterial.deleteMaterialsByPattern(item.id, tx);
    await patternMaterial.insertPatternMaterials(
      mockPatterns.flatMap((item) =>
        item.materials.map((entry, position) => ({
          patternId: item.id,
          name: entry.name,
          productId: entry.materialId ? (productIds.get(entry.materialId) ?? null) : null,
          position,
        })),
      ),
      tx,
    );
    return { products: groups.length, withColors: groups.filter((group) => group.members.length).length };
  });

  console.log(
    `✓ Seed: ${seeded.products} бараа (${seeded.withColors} нь өнгөтэй), ${mockCourses.length} сургалт, ${mockPatterns.length} схем (байгааг алгассан), ${Object.values(seedCategories).flat().reduce((sum, top) => sum + 1 + top.subs.length, 0)} ангилал`,
  );
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("✗ Seed амжилтгүй:", error instanceof Error ? error.message : error);
    process.exit(1);
  });
