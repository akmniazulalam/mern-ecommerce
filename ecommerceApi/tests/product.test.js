process.env.DB_URL = "mongodb://127.0.0.1:27017/test";
process.env.SESSION_SECRET = "test-session-secret";
process.env.JWT_SECRET = "test-jwt-secret";
process.env.CLOUD_NAME = "test-cloud";
process.env.API_KEY = "test-api-key";
process.env.API_SECRET = "test-api-secret";
process.env.RESEND_API_KEY = "test-resend-key";
process.env.PRIMARY_ADMIN_EMAIL = "admin@example.com";
process.env.DEMO_ADMIN_EMAIL = "demo@example.com";

const request = require("supertest");
const app = require("../src/app");
const mongoose = require("mongoose");
const Product = require("../src/modules/product/product.model");

describe("GET /api/v1/product/getproduct", () => {
  let testProduct;

  beforeEach(async () => {
    testProduct = await Product.create({
      name: `Test Product ${Date.now()}`,
      description: "Product created for integration testing",
      category: "Test Category",
      variants: [
        {
          sku: `TEST-${Date.now()}`,
          size: "M",
          color: "Black",
          price: 1000,
          stock: 10,
        },
      ],
    });
  });

  afterEach(async () => {
    if (testProduct) {
      await Product.findByIdAndDelete(testProduct._id);
    }
  });

  it("should return all products", async () => {
    const response = await request(app).get("/api/v1/product/getproduct");

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Success");

    expect(response.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          _id: testProduct._id.toString(),
        }),
      ]),
    );

    expect(response.body.meta.total).toBeGreaterThanOrEqual(1);
  });
});

describe("GET /api/v1/product/getproduct - Empty List", () => {
  it("should return an empty array when no products exist", async () => {
    const response = await request(app).get("/api/v1/product/getproduct");

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Success");
    expect(response.body.data).toEqual([]);
    expect(response.body.meta.total).toBe(0);
  });
});

describe("GET /api/v1/product/singleproduct/:id", () => {
  let testProduct;

  beforeEach(async () => {
    testProduct = await Product.create({
      name: `Single Test Product ${Date.now()}`,
      description: "Product created for single product testing",
      category: "Test Category",
      variants: [
        {
          sku: `SINGLE-${Date.now()}`,
          price: 1500,
          stock: 10,
          color: "Black",
          size: "M",
        },
      ],
    });
  });

  afterEach(async () => {
    if (testProduct) {
      await Product.findByIdAndDelete(testProduct._id);
    }
  });

  it("should return a single product by ID", async () => {
    const response = await request(app).get(
      `/api/v1/product/singleproduct/${testProduct._id}`,
    );

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Success");

    expect(response.body.data).toEqual(
      expect.objectContaining({
        _id: testProduct._id.toString(),
        name: testProduct.name,
        description: testProduct.description,
      }),
    );
  });
});

describe("GET /api/v1/product/singleproduct/:id - Invalid ID", () => {
  it("should return 400 when product ID is invalid", async () => {
    const response = await request(app).get(
      "/api/v1/product/singleproduct/abc123",
    );

    expect(response.status).toBe(400);
  });
});

describe("GET /api/v1/product/singleproduct/:id - Not Found", () => {
  it("should return 404 when product does not exist", async () => {
    const nonExistentId = new mongoose.Types.ObjectId();

    const response = await request(app).get(
      `/api/v1/product/singleproduct/${nonExistentId}`,
    );

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Product not found");
  });
});

describe("GET /api/v1/product/:id/variants", () => {
  let testProduct;

  beforeEach(async () => {
    testProduct = await Product.create({
      name: `Variant Test Product ${Date.now()}`,
      description: "Product created for variant testing",
      category: "Test Category",
      variants: [
        {
          sku: `VAR-A-${Date.now()}`,
          size: "M",
          color: "Black",
          price: 1500,
          stock: 10,
        },
        {
          sku: `VAR-B-${Date.now()}`,
          size: "L",
          color: "White",
          price: 1800,
          stock: 5,
        },
      ],
    });
  });

  afterEach(async () => {
    if (testProduct) {
      await Product.findByIdAndDelete(testProduct._id);
    }
  });

  it("should return all variants of a product", async () => {
    const response = await request(app).get(
      `/api/v1/product/${testProduct._id}/variants`,
    );

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Success");

    expect(response.body.data).toHaveLength(2);

    expect(response.body.meta).toEqual({
      productId: testProduct._id.toString(),
      productName: testProduct.name,
      variantCount: 2,
    });

    expect(response.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          sku: `VAR-A-${testProduct.variants[0].sku.split("-").pop()}`,
          size: "M",
          color: "Black",
          price: 1500,
          stock: 10,
        }),
        expect.objectContaining({
          sku: `VAR-B-${testProduct.variants[1].sku.split("-").pop()}`,
          size: "L",
          color: "White",
          price: 1800,
          stock: 5,
        }),
      ]),
    );
  });
});

describe("GET /api/v1/product/:id/variants - Not Found", () => {
  it("should return 404 when product does not exist", async () => {
    const nonExistentId = new mongoose.Types.ObjectId();

    const response = await request(app).get(
      `/api/v1/product/${nonExistentId}/variants`,
    );

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Product not found");
  });
});

describe("GET /api/v1/product/:id/variants - Empty Variants", () => {
  let testProduct;

  beforeEach(async () => {
    testProduct = await Product.create({
      name: `Empty Variant Product ${Date.now()}`,
      description: "Product without variants",
      category: "Test Category",
      variants: [],
    });
  });

  afterEach(async () => {
    if (testProduct) {
      await Product.findByIdAndDelete(testProduct._id);
    }
  });

  it("should return an empty array when product has no variants", async () => {
    const response = await request(app).get(
      `/api/v1/product/${testProduct._id}/variants`,
    );

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Success");
    expect(response.body.data).toEqual([]);

    expect(response.body.meta).toEqual({
      productId: testProduct._id.toString(),
      productName: testProduct.name,
      variantCount: 0,
    });
  });
});

describe("GET /api/v1/product/getproduct - Pagination", () => {
  let testProducts = [];

  beforeEach(async () => {
    testProducts = await Product.create([
      {
        name: `Pagination Product A ${Date.now()}`,
        description: "First pagination product",
        variants: [{ price: 1000, stock: 10 }],
      },
      {
        name: `Pagination Product B ${Date.now()}`,
        description: "Second pagination product",
        variants: [{ price: 2000, stock: 10 }],
      },
      {
        name: `Pagination Product C ${Date.now()}`,
        description: "Third pagination product",
        variants: [{ price: 3000, stock: 10 }],
      },
    ]);
  });

  afterEach(async () => {
    await Product.deleteMany({
      _id: { $in: testProducts.map((product) => product._id) },
    });
  });

  it("should return only 2 products when limit is 2", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?page=1&limit=2",
    );

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(2);

    expect(response.body.meta.page).toBe(1);
    expect(response.body.meta.limit).toBe(2);
    expect(response.body.meta.total).toBeGreaterThanOrEqual(3);
  });
});

describe("GET /api/v1/product/getproduct - Second Page Pagination", () => {
  let testProducts = [];

  beforeEach(async () => {
    testProducts = await Product.create([
      {
        name: `Page Test A ${Date.now()}`,
        description: "First pagination product",
        variants: [{ price: 1000, stock: 10 }],
      },
      {
        name: `Page Test B ${Date.now()}`,
        description: "Second pagination product",
        variants: [{ price: 2000, stock: 10 }],
      },
      {
        name: `Page Test C ${Date.now()}`,
        description: "Third pagination product",
        variants: [{ price: 3000, stock: 10 }],
      },
      {
        name: `Page Test D ${Date.now()}`,
        description: "Fourth pagination product",
        variants: [{ price: 4000, stock: 10 }],
      },
    ]);
  });

  afterEach(async () => {
    await Product.deleteMany({
      _id: {
        $in: testProducts.map((product) => product._id),
      },
    });
  });

  it("should return products from the second page", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?page=2&limit=2",
    );

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(2);
    expect(response.body.meta.hasNextPage).toBe(false);
    expect(response.body.meta.hasPrevPage).toBe(true);
    expect(response.body.meta.totalPages).toBe(2);
    expect(response.body.meta.page).toBe(2);
    expect(response.body.meta.limit).toBe(2);
  });

  it("should return empty data when requesting a page beyond available pages", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?page=3&limit=2",
    );

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(0);
    expect(response.body.meta.page).toBe(3);
    expect(response.body.meta.limit).toBe(2);
    expect(response.body.meta.totalPages).toBe(2);
    expect(response.body.meta.hasNextPage).toBe(false);
    expect(response.body.meta.hasPrevPage).toBe(true);
  });

  it("should return 400 when page number is zero", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?page=0",
    );

    expect(response.status).toBe(400);
    expect(response.body.field).toBe("page");
    expect(response.body.message).toBe("page must be a positive integer");
  });

  it("should return 400 when limit exceeds maximum allowed value", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?limit=101",
    );

    expect(response.status).toBe(400);
    expect(response.body.field).toBe("limit");
    expect(response.body.message).toBe("limit cannot be greater than 100");
  });

  it("should return 400 when minPrice is greater than maxPrice", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?minPrice=2000&maxPrice=1000",
    );

    expect(response.status).toBe(400);
    expect(response.body.field).toBe("maxPrice");
    expect(response.body.message).toBe(
      "maxPrice must be greater than or equal to minPrice",
    );
  });

  it("should return 400 when minPrice is negative", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?minPrice=-100",
    );

    expect(response.status).toBe(400);
    expect(response.body.field).toBe("minPrice");
  });

  it("should return 400 when maxPrice is negative", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?maxPrice=-500",
    );

    expect(response.status).toBe(400);
    expect(response.body.field).toBe("maxPrice");
  });

  it("should return 400 when minPrice is not a valid number", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?minPrice=abc",
    );

    expect(response.status).toBe(400);
    expect(response.body.field).toBe("minPrice");
  });

  it("should return 400 when maxPrice is not a valid number", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?maxPrice=abc",
    );

    expect(response.status).toBe(400);
    expect(response.body.field).toBe("maxPrice");
  });

  it("should accept a valid price range", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?minPrice=1000&maxPrice=5000",
    );

    expect(response.status).toBe(200);
    expect(response.body.meta.filters.minPrice).toBe(1000);
    expect(response.body.meta.filters.maxPrice).toBe(5000);
  });
});

describe("GET /api/v1/product/getproduct - Price Filtering", () => {
  let testProducts = [];

  beforeEach(async () => {
    testProducts = await Product.create([
      {
        name: `Price Test A ${Date.now()}`,
        description: "Low price product",
        category: "Electronics",
        variants: [{ price: 1000, stock: 10, badge: "Best Seller" }],
      },
      {
        name: `Price Test B ${Date.now()}`,
        description: "Middle price product",
        category: "Electronics",
        variants: [{ price: 3000, stock: 10 }],
      },
      {
        name: `Price Test C ${Date.now()}`,
        description: "High price product",
        category: "Electronics",
        variants: [{ price: 6000, stock: 0 }],
      },
    ]);
  });

  afterEach(async () => {
    await Product.deleteMany({
      _id: { $in: testProducts.map((product) => product._id) },
    });
  });

  it("should return only products within the given price range", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?minPrice=2000&maxPrice=5000",
    );

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);

    expect(response.body.data[0].name).toBe(testProducts[1].name);
    expect(response.body.data[0].variants[0].price).toBe(3000);

    expect(response.body.meta.total).toBe(1);
  });

  it("should return products with price greater than or equal to minPrice", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?minPrice=2000",
    );

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(2);

    const prices = response.body.data.map(
      (product) => product.variants[0].price,
    );

    expect(prices).toEqual(expect.arrayContaining([3000, 6000]));
  });

  it("should return products with price less than or equal to maxPrice", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?maxPrice=4000",
    );

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(2);

    const prices = response.body.data.map(
      (product) => product.variants[0].price,
    );

    expect(prices).toEqual(expect.arrayContaining([1000, 3000]));
  });

  it("should return a product when at least one variant matches the price range", async () => {
    const multiVariantProduct = await Product.create({
      name: `Multi Variant Price Test ${Date.now()}`,
      description: "Product with multiple variants",
      variants: [
        { price: 1000, stock: 10 },
        { price: 3000, stock: 10 },
        { price: 6000, stock: 10 },
      ],
    });

    const response = await request(app).get(
      "/api/v1/product/getproduct?minPrice=2000&maxPrice=4000",
    );

    expect(response.status).toBe(200);

    const matchingProduct = response.body.data.find(
      (product) => product._id === multiVariantProduct._id.toString(),
    );

    expect(matchingProduct).toBeDefined();

    await Product.deleteOne({ _id: multiVariantProduct._id });
  });

  it("should return a product when at least one variant matches minPrice", async () => {
    const multiVariantProduct = await Product.create({
      name: `Multi Variant Min Price ${Date.now()}`,
      description: "Product with multiple variants",
      variants: [
        { price: 1000, stock: 10 },
        { price: 3000, stock: 10 },
        { price: 6000, stock: 10 },
      ],
    });

    try {
      const response = await request(app).get(
        "/api/v1/product/getproduct?minPrice=2000",
      );

      expect(response.status).toBe(200);

      const matchingProduct = response.body.data.find(
        (product) => product._id === multiVariantProduct._id.toString(),
      );

      expect(matchingProduct).toBeDefined();
    } finally {
      await Product.deleteOne({ _id: multiVariantProduct._id });
    }
  });

  it("should return a product when at least one variant matches maxPrice", async () => {
    const multiVariantProduct = await Product.create({
      name: `Multi Variant Max Price ${Date.now()}`,
      description: "Product with multiple variants",
      variants: [
        { price: 1000, stock: 10 },
        { price: 3000, stock: 10 },
        { price: 6000, stock: 10 },
      ],
    });

    try {
      const response = await request(app).get(
        "/api/v1/product/getproduct?maxPrice=4000",
      );

      expect(response.status).toBe(200);

      const matchingProduct = response.body.data.find(
        (product) => product._id === multiVariantProduct._id.toString(),
      );

      expect(matchingProduct).toBeDefined();
    } finally {
      await Product.deleteOne({ _id: multiVariantProduct._id });
    }
  });

  it("should return empty data when no products match the price range", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?minPrice=7000&maxPrice=9000",
    );

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(0);
    expect(response.body.meta.total).toBe(0);
  });

  it("should include products whose prices match the price range boundaries", async () => {
    const boundaryProducts = await Product.create([
      {
        name: `Boundary Min ${Date.now()}`,
        description: "Minimum boundary product",
        variants: [{ price: 2000, stock: 10 }],
      },
      {
        name: `Boundary Max ${Date.now()}`,
        description: "Maximum boundary product",
        variants: [{ price: 4000, stock: 10 }],
      },
    ]);

    try {
      const response = await request(app).get(
        "/api/v1/product/getproduct?minPrice=2000&maxPrice=4000",
      );

      expect(response.status).toBe(200);
      expect(response.body.data).toHaveLength(3);

      const prices = response.body.data.map(
        (product) => product.variants[0].price,
      );

      expect(prices).toEqual(expect.arrayContaining([2000, 3000, 4000]));
    } finally {
      await Product.deleteMany({
        _id: { $in: boundaryProducts.map((product) => product._id) },
      });
    }
  });

  it("should return 400 when minPrice is greater than maxPrice", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?minPrice=5000&maxPrice=2000",
    );

    expect(response.status).toBe(400);
    expect(response.body.field).toBe("maxPrice");
    expect(response.body.message).toBe(
      "maxPrice must be greater than or equal to minPrice",
    );
  });

  it("should return 400 when minPrice is negative", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?minPrice=-100",
    );

    expect(response.status).toBe(400);
    expect(response.body.field).toBe("minPrice");
    expect(response.body.message).toBe(
      "minPrice must be a non-negative number",
    );
  });

  it("should return 400 when maxPrice is negative", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?maxPrice=-500",
    );

    expect(response.status).toBe(400);
    expect(response.body.field).toBe("maxPrice");
    expect(response.body.message).toBe(
      "maxPrice must be a non-negative number",
    );
  });

  it("should return 400 when minPrice is not a valid number", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?minPrice=abc",
    );

    expect(response.status).toBe(400);
    expect(response.body.field).toBe("minPrice");
    expect(response.body.message).toBe(
      "minPrice must be a non-negative number",
    );
  });

  it("should return 400 when maxPrice is not a valid number", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?maxPrice=abc",
    );

    expect(response.status).toBe(400);
    expect(response.body.field).toBe("maxPrice");
    expect(response.body.message).toBe(
      "maxPrice must be a non-negative number",
    );
  });

  it("should return 400 when minSalePrice is greater than maxSalePrice", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?minSalePrice=5000&maxSalePrice=2000",
    );

    expect(response.status).toBe(400);
    expect(response.body.field).toBe("maxSalePrice");
    expect(response.body.message).toBe(
      "maxSalePrice must be greater than or equal to minSalePrice",
    );
  });

  it("should return 400 when minSalePrice is negative", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?minSalePrice=-100",
    );

    expect(response.status).toBe(400);
    expect(response.body.field).toBe("minSalePrice");
    expect(response.body.message).toBe(
      "minSalePrice must be a non-negative number",
    );
  });

  it("should return 400 when maxSalePrice is negative", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?maxSalePrice=-500",
    );

    expect(response.status).toBe(400);
    expect(response.body.field).toBe("maxSalePrice");
    expect(response.body.message).toBe(
      "maxSalePrice must be a non-negative number",
    );
  });

  it("should return 400 when minSalePrice is not a valid number", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?minSalePrice=abc",
    );

    expect(response.status).toBe(400);
    expect(response.body.field).toBe("minSalePrice");
    expect(response.body.message).toBe(
      "minSalePrice must be a non-negative number",
    );
  });

  it("should return 400 when maxSalePrice is not a valid number", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?maxSalePrice=abc",
    );

    expect(response.status).toBe(400);
    expect(response.body.field).toBe("maxSalePrice");
    expect(response.body.message).toBe(
      "maxSalePrice must be a non-negative number",
    );
  });

  it("should return 400 when minSaleStartDate is invalid", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?minSaleStartDate=invalid-date",
    );

    expect(response.status).toBe(400);
    expect(response.body.field).toBe("minSaleStartDate");
    expect(response.body.message).toBe("minSaleStartDate must be a valid date");
  });

  it("should return 400 when maxSaleStartDate is invalid", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?maxSaleStartDate=invalid-date",
    );

    expect(response.status).toBe(400);
    expect(response.body.field).toBe("maxSaleStartDate");
    expect(response.body.message).toBe("maxSaleStartDate must be a valid date");
  });

  it("should return 400 when minSaleStartDate is greater than maxSaleStartDate", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?minSaleStartDate=2026-12-20&maxSaleStartDate=2026-12-10",
    );

    expect(response.status).toBe(400);
    expect(response.body.field).toBe("maxSaleStartDate");
    expect(response.body.message).toBe(
      "maxSaleStartDate must be greater than or equal to minSaleStartDate",
    );
  });

  it("should return 400 when minSaleEndDate is invalid", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?minSaleEndDate=invalid-date",
    );

    expect(response.status).toBe(400);
    expect(response.body.field).toBe("minSaleEndDate");
    expect(response.body.message).toBe("minSaleEndDate must be a valid date");
  });

  it("should return 400 when maxSaleEndDate is invalid", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?maxSaleEndDate=invalid-date",
    );

    expect(response.status).toBe(400);
    expect(response.body.field).toBe("maxSaleEndDate");
    expect(response.body.message).toBe("maxSaleEndDate must be a valid date");
  });

  it("should return 400 when minSaleEndDate is greater than maxSaleEndDate", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?minSaleEndDate=2026-12-20&maxSaleEndDate=2026-12-10",
    );

    expect(response.status).toBe(400);
    expect(response.body.field).toBe("maxSaleEndDate");
    expect(response.body.message).toBe(
      "maxSaleEndDate must be greater than or equal to minSaleEndDate",
    );
  });

  it("should return 400 when sort option is unsupported", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?sort=invalid-sort",
    );

    expect(response.status).toBe(400);
    expect(response.body.field).toBe("sort");
    expect(response.body.message).toBe("Unsupported product sort option");
  });

  it("should return 400 when stock filter is invalid", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?stock=invalid",
    );

    expect(response.status).toBe(400);
    expect(response.body.field).toBe("stock");
  });

  it("should return 400 when search query exceeds 100 characters", async () => {
    const longSearch = "a".repeat(101);

    const response = await request(app).get(
      `/api/v1/product/getproduct?search=${longSearch}`,
    );

    expect(response.status).toBe(400);
    expect(response.body.field).toBe("search");
    expect(response.body.message).toBe(
      "search cannot be longer than 100 characters",
    );
  });

  it("should return 400 when category query exceeds 100 characters", async () => {
    const longCategory = "a".repeat(101);

    const response = await request(app).get(
      `/api/v1/product/getproduct?category=${longCategory}`,
    );

    expect(response.status).toBe(400);
    expect(response.body.field).toBe("category");
    expect(response.body.message).toBe(
      "category cannot be longer than 100 characters",
    );
  });

  it("should return 400 when offer filter is invalid", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?offer=false",
    );

    expect(response.status).toBe(400);
    expect(response.body.field).toBe("offer");
    expect(response.body.message).toBe("offer must be true");
  });

  it("should return products matching the search query", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?search=Price%20Test%20A",
    );

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Success");

    expect(
      response.body.data.some((product) =>
        product.name.includes("Price Test A"),
      ),
    ).toBe(true);
  });

  it("should return an empty array when no products match the search query", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?search=NonExistingProductXYZ",
    );

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Success");
    expect(response.body.data).toEqual([]);
    expect(response.body.meta.total).toBe(0);
  });

  it("should return only products with offers when offer filter is true", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?offer=true",
    );

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Success");

    expect(
      response.body.data.every((product) =>
        product.variants.some((variant) => variant.salePrice !== null),
      ),
    ).toBe(true);
  });

  it("should return an empty array when no products match the category", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?category=NonExistingCategoryXYZ",
    );

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Success");
    expect(response.body.data).toEqual([]);
    expect(response.body.meta.total).toBe(0);
  });

  it("should return products matching the category filter", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?category=Electronics",
    );

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Success");
    expect(response.body.data.length).toBeGreaterThan(0);

    expect(
      response.body.data.every((product) => product.category === "Electronics"),
    ).toBe(true);
  });

  it("should return products matching the badge filter", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?badge=best-seller",
    );

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Success");

    expect(response.body.data.length).toBeGreaterThan(0);

    expect(
      response.body.data.every((product) =>
        product.variants.some((variant) => variant.badge === "Best Seller"),
      ),
    ).toBe(true);
  });

  it("should return an empty array when no products match the badge filter", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?badge=popular",
    );

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Success");
    expect(response.body.data).toEqual([]);
    expect(response.body.meta.total).toBe(0);
  });

  it("should return only products that are in stock", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?stock=in-stock",
    );

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Success");
    expect(response.body.data.length).toBeGreaterThan(0);

    expect(
      response.body.data.every((product) =>
        product.variants.some((variant) => variant.stock > 0),
      ),
    ).toBe(true);
  });

  it("should return only products that are out of stock", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?stock=out-of-stock",
    );

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Success");
    expect(response.body.data.length).toBeGreaterThan(0);

    expect(
      response.body.data.every((product) =>
        product.variants.some((variant) => variant.stock <= 0),
      ),
    ).toBe(true);
  });

  it("should return products with stock greater than or equal to the given quantity", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?stock=5",
    );

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Success");
    expect(response.body.data.length).toBeGreaterThan(0);

    expect(
      response.body.data.every((product) =>
        product.variants.some((variant) => variant.stock >= 5),
      ),
    ).toBe(true);
  });

  it("should return products sorted by latest first", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?sort=latest",
    );

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Success");
    expect(response.body.data.length).toBeGreaterThan(1);

    const dates = response.body.data.map((product) =>
      new Date(product.createdAt).getTime(),
    );

    expect(dates).toEqual([...dates].sort((a, b) => b - a));
  });

  it("should return products sorted by oldest first", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?sort=oldest",
    );

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Success");
    expect(response.body.data.length).toBeGreaterThan(1);

    const dates = response.body.data.map((product) =>
      new Date(product.createdAt).getTime(),
    );

    expect(dates).toEqual([...dates].sort((a, b) => a - b));
  });

  it("should return products sorted by price low to high", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?sort=price-asc",
    );

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Success");
    expect(response.body.data.length).toBeGreaterThan(1);

    const prices = response.body.data.map((product) =>
      Math.min(...product.variants.map((variant) => variant.price)),
    );

    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  it("should return products sorted by price high to low", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?sort=price-desc",
    );

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Success");
    expect(response.body.data.length).toBeGreaterThan(1);

    const prices = response.body.data.map((product) =>
      Math.max(...product.variants.map((variant) => variant.price)),
    );

    expect(prices).toEqual([...prices].sort((a, b) => b - a));
  });

  it("should return products sorted by name A to Z", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?sort=name-asc",
    );

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Success");
    expect(response.body.data.length).toBeGreaterThan(1);

    const names = response.body.data.map((product) => product.name);

    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "en")));
  });

  it("should return products sorted by name Z to A", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?sort=name-desc",
    );

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Success");
    expect(response.body.data.length).toBeGreaterThan(1);

    const names = response.body.data.map((product) => product.name);

    expect(names).toEqual([...names].sort((a, b) => b.localeCompare(a, "en")));
  });

  it("should return products sorted by stock high to low", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?sort=stock-desc",
    );

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Success");
    expect(response.body.data.length).toBeGreaterThan(1);

    const stocks = response.body.data.map((product) =>
      product.variants.reduce((total, variant) => total + variant.stock, 0),
    );

    expect(stocks).toEqual([...stocks].sort((a, b) => b - a));
  });

  it("should return products sorted by stock low to high", async () => {
    const response = await request(app).get(
      "/api/v1/product/getproduct?sort=stock-asc",
    );

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Success");
    expect(response.body.data.length).toBeGreaterThan(1);

    const stocks = response.body.data.map((product) =>
      product.variants.reduce((total, variant) => total + variant.stock, 0),
    );

    expect(stocks).toEqual([...stocks].sort((a, b) => a - b));
  });
});
