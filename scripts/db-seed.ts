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
  const { productColors } = await import("@/types/catalog");
  const { mockProducts } = await import("@/server/mock/products");
  const { mockCourses } = await import("@/server/mock/courses");
  const { mockPatterns } = await import("@/server/mock/patterns");
  const galleryImages = (await import("@/lib/content/gallery-images.json")).default;
  const color = await import("@/server/repository/catalog/color");
  const brand = await import("@/server/repository/catalog/brand");
  const categoryType = await import("@/server/repository/catalog/category-type");
  const category = await import("@/server/repository/catalog/category");
  const origin = await import("@/server/repository/catalog/origin");
  const product = await import("@/server/repository/catalog/product");
  const productImage = await import("@/server/repository/catalog/product-image");
  const productColor = await import("@/server/repository/catalog/product-color");
  const course = await import("@/server/repository/course/course");
  const courseImage = await import("@/server/repository/course/course-image");
  const courseOutcome = await import("@/server/repository/course/course-outcome");
  const courseTopic = await import("@/server/repository/course/course-topic");
  const lesson = await import("@/server/repository/course/lesson");
  const pattern = await import("@/server/repository/pattern/pattern");
  const patternMaterial = await import("@/server/repository/pattern/pattern-material");

  const db = getDb();
  const existing = await product.countProducts(db);
  if (existing > 0) {
    console.log(`DB-д ${existing} бараа аль хэдийн байна — seed алгаслаа.`);
    return;
  }

  // Жагсаалтын дараалал mock-ийнхтэй ижил байхаар created_at-ийг секундээр зөрүүлнэ (бараа: шинэ нь эхэнд, сургалт: хуучин нь эхэнд).
  const base = Date.now();
  const at = (offsetSeconds: number) => new Date(base + offsetSeconds * 1000);

  await db.transaction(async (tx) => {
    await color.insertColors(
      Object.entries(productColors).map(([key, value], position) => ({
        key: key as keyof typeof productColors,
        label: value.label,
        hex: value.hex,
        position,
      })),
      tx,
    );

    const brandNames = [...new Set(mockProducts.map((item) => item.brand).filter((name): name is string => !!name))];
    const brandIds = new Map((await brand.insertBrands(brandNames.map((name) => ({ name })), tx)).map((row) => [row.name, row.id]));

    // Ангилал: "<type>|<нэр>" ба "<type>|<нэр>|<дэд нэр>" → id
    const originIds = new Map(
      (await origin.insertOrigins(seedOrigins.map((name, position) => ({ name, position })), tx)).map((row) => [row.name, row.id]),
    );
    const originIdOf = (name?: string) => {
      if (!name) return null;
      const id = originIds.get(name);
      if (!id) throw new Error(`Гарал үүсэл олдсонгүй: ${name}`);
      return id;
    };

    const types = await categoryType.insertCategoryTypes(
      [
        { code: "HANDMADE", name: "Бүтээгдэхүүн" },
        { code: "MATERIAL", name: "Материал" },
      ],
      tx,
    );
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

    // md_product.id = uuid: mock-ийн id (navchtai-green г.м.) → шинэ uuid; зураг, өнгө, схемийн материал үүгээр холбогдоно.
    const productIds = new Map(mockProducts.map((item) => [item.id, randomUUID()]));
    const productIdOf = (mockId: string) => productIds.get(mockId)!;

    await product.insertProducts(
      mockProducts.map((item, index) => {
        const key = item.subcategory ? `${item.type}|${item.category}|${item.subcategory}` : `${item.type}|${item.category}`;
        const categoryId = categoryIds.get(key);
        if (!categoryId) throw new Error(`Ангилал олдсонгүй: ${key} (${item.id})`);
        return {
          id: productIdOf(item.id),
          categoryId,
          brandId: item.brand ? brandIds.get(item.brand) : null,
          name: item.name,
          description: item.description,
          price: item.price,
          stock: item.stock,
          availability: item.availability,
          leadDays: item.leadDays ?? null,
          originId: originIdOf(item.origin),
          createdAt: at(-index),
        };
      }),
      tx,
    );
    await productImage.insertProductImages(
      mockProducts.flatMap((item) => item.images.map((path, position) => ({ productId: productIdOf(item.id), path, position }))),
      tx,
    );
    await productColor.insertProductColors(
      mockProducts.flatMap((item) => [...new Set(item.colors ?? [])].map((colorKey) => ({ productId: productIdOf(item.id), colorKey }))),
      tx,
    );

    // Сургалтын зураг server/mock/db.ts-тэй ижлээр gallery-images.json-оос олдоно.
    const coverFor = (source: string) => galleryImages.find((image) => image.source === source)?.src ?? "/Hero.jpg";
    await course.insertCourses(
      mockCourses.map((item, index) => ({
        id: item.id,
        title: item.title,
        description: item.description,
        price: item.price,
        coverImage: coverFor(item.coverSource),
        level: item.level,
        totalDuration: item.totalDuration,
        createdAt: at(index),
      })),
      tx,
    );
    await courseImage.insertCourseImages(
      mockCourses.flatMap((item) =>
        (item.gallerySources ?? []).map((source, position) => ({ courseId: item.id, path: coverFor(source), position })),
      ),
      tx,
    );
    await courseOutcome.insertCourseOutcomes(
      mockCourses.flatMap((item) => item.outcomes.map((content, position) => ({ courseId: item.id, content, position }))),
      tx,
    );
    await courseTopic.insertCourseTopics(
      mockCourses.flatMap((item) => item.topics.map((topic) => ({ courseId: item.id, topic }))),
      tx,
    );
    await lesson.insertLessons(
      mockCourses.flatMap((item) =>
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

    await pattern.insertPatterns(
      mockPatterns.map((item) => ({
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
  });

  console.log(
    `✓ Seed: ${mockProducts.length} бараа, ${mockCourses.length} сургалт, ${mockPatterns.length} схем, ${Object.values(seedCategories).flat().reduce((sum, top) => sum + 1 + top.subs.length, 0)} ангилал`,
  );
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("✗ Seed амжилтгүй:", error instanceof Error ? error.message : error);
    process.exit(1);
  });
