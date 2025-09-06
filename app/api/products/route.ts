import { type NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/database"
import { randomUUID } from "crypto"

export async function GET(request: NextRequest) {
  try {
    console.log("[v0] API: GET /api/products called")

    const { searchParams } = new URL(request.url)
    const sellerId = searchParams.get("sellerId")

    let products
    if (sellerId) {
      console.log("[v0] API: Fetching products for seller:", sellerId)
      products = await db.getProductsBySeller(sellerId)
    } else {
      console.log("[v0] API: Fetching all products")
      products = await db.getAllProducts()
    }

    console.log("[v0] API: Found", products.length, "products")
    return NextResponse.json({ products })
  } catch (error) {
    console.error("[v0] API: Get products error:", error)
    console.error("[v0] API: Error stack:", error instanceof Error ? error.stack : "No stack trace")
    return NextResponse.json(
      {
        error: "Internal server error",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const productData = await request.json()

    if (!productData.title || !productData.description || !productData.price) {
      return NextResponse.json({ error: "Title, description, and price are required" }, { status: 400 })
    }

    const productId = randomUUID()

    const newProduct = {
      id: productId,
      title: productData.title,
      description: productData.description,
      price: productData.price,
      originalPrice: productData.originalPrice,
      category: productData.category,
      condition: productData.condition,
      images: productData.images || [],
      sellerId: productData.sellerId,
      sellerName: productData.sellerName,
      sellerAvatar: productData.sellerAvatar,
      status: productData.status || "active",
      views: 0,
      favorites: 0,
      tags: productData.tags || [],
    }

    const createdProduct = await db.createProduct(newProduct)

    return NextResponse.json({ product: createdProduct }, { status: 201 })
  } catch (error) {
    console.error("[v0] API: Create product error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
