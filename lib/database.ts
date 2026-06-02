// MongoDB database implementation for EcoFinds Marketplace
import { MongoClient, type Db, type Collection } from "mongodb"

export interface User {
  _id?: string
  id: string
  name: string
  email: string
  password_hash: string
  avatar: string
  created_at: string
}

export interface Product {
  _id?: string
  id: string
  title: string
  description: string
  price: number
  originalPrice?: number
  category: string
  condition: string
  images: string[]
  sellerId: string
  sellerName: string
  sellerAvatar: string
  status: string
  views: number
  favorites: number
  tags: string[]
  createdAt: string
}

export interface CartItem {
  _id?: string
  id: string
  userId: string
  productId: string
  quantity: number
  addedAt: string
}

class MongoDatabase {
  private client: MongoClient | null = null
  private db: Db | null = null
  private isConnected = false
  private fallbackUsers: User[] = []
  private fallbackProducts: Product[] = []
  private fallbackCartItems: CartItem[] = []

  constructor() {
    this.connect()
  }

  private async connect() {
    try {
      const connectionString = process.env.MONGODB_URI || "mongodb://localhost:27017/ecofinds"
      this.client = new MongoClient(connectionString)
      await this.client.connect()
      this.db = this.client.db("ecofinds")
      this.isConnected = true
      console.log("[v0] Connected to MongoDB successfully")

      // Seed data if collections are empty
      await this.seedDataIfEmpty()
    } catch (error) {
      console.error("[v0] MongoDB connection error:", error)
      // Fallback to in-memory storage for development
      this.setupFallback()
    }
  }

  private setupFallback() {
    console.log("[v0] Using fallback in-memory storage")
    this.isConnected = false
    if (this.fallbackProducts.length === 0) {
      this.fallbackProducts = this.getSampleProducts()
    }

    if (this.fallbackUsers.length === 0) {
      this.fallbackUsers = [this.getSampleUser()]
    }
  }

  private async ensureConnection() {
    if (!this.isConnected || !this.db) {
      await this.connect()
    }
  }

  private getCollection<T extends Document>(name: string): Collection<T> {
    if (!this.db) throw new Error("Database not connected")
    return this.db.collection<T>(name)
  }

  // User methods
  async createUser(userData: {
    id: string
    name: string
    email: string
    passwordHash: string
    avatar: string
  }): Promise<User> {
    await this.ensureConnection()

    const user: User = {
      id: userData.id,
      name: userData.name,
      email: userData.email,
      password_hash: userData.passwordHash,
      avatar: userData.avatar,
      created_at: new Date().toISOString(),
    }

    if (this.isConnected) {
      const collection = this.getCollection<User>("users")
      await collection.insertOne(user)
    } else {
      this.fallbackUsers = this.fallbackUsers.filter((existing) => existing.email !== user.email)
      this.fallbackUsers.push(user)
    }

    return user
  }

  async getUserByEmail(email: string): Promise<User | null> {
    await this.ensureConnection()

    if (this.isConnected) {
      const collection = this.getCollection<User>("users")
      return await collection.findOne({ email })
    }

    return this.fallbackUsers.find((user) => user.email === email) || null
  }

  async getUserById(id: string): Promise<User | null> {
    await this.ensureConnection()

    if (this.isConnected) {
      const collection = this.getCollection<User>("users")
      return await collection.findOne({ id })
    }

    return this.fallbackUsers.find((user) => user.id === id) || null
  }

  async updateUser(id: string, updates: Partial<Omit<User, "id" | "created_at">>): Promise<boolean> {
    await this.ensureConnection()

    if (this.isConnected) {
      // Handle passwordHash update (convert from API naming)
      if ("passwordHash" in updates) {
        const { passwordHash, ...otherUpdates } = updates as any
        updates = { ...otherUpdates, password_hash: passwordHash }
      }

      const collection = this.getCollection<User>("users")
      const result = await collection.updateOne({ id }, { $set: updates })
      return result.modifiedCount > 0
    }

    const index = this.fallbackUsers.findIndex((user) => user.id === id)
    if (index === -1) return false

    this.fallbackUsers[index] = { ...this.fallbackUsers[index], ...(updates as Partial<User>) }
    return true
  }

  // Product methods
  async createProduct(productData: Omit<Product, "createdAt">): Promise<Product> {
    await this.ensureConnection()

    const product: Product = {
      ...productData,
      createdAt: new Date().toISOString(),
    }

    if (this.isConnected) {
      const collection = this.getCollection<Product>("products")
      await collection.insertOne(product)
    } else {
      this.fallbackProducts.push(product)
    }

    return product
  }

  async getAllProducts(): Promise<Product[]> {
    await this.ensureConnection()

    if (this.isConnected) {
      const collection = this.getCollection<Product>("products")
      return await collection.find({}).toArray()
    }

    return this.fallbackProducts.length > 0 ? this.fallbackProducts : this.getSampleProducts()
  }

  async getProductById(id: string): Promise<Product | null> {
    await this.ensureConnection()

    if (this.isConnected) {
      const collection = this.getCollection<Product>("products")
      return await collection.findOne({ id })
    }

    return this.fallbackProducts.find((product) => product.id === id) || null
  }

  async getProductsBySeller(sellerId: string): Promise<Product[]> {
    await this.ensureConnection()

    if (this.isConnected) {
      const collection = this.getCollection<Product>("products")
      return await collection.find({ sellerId }).toArray()
    }

    return this.fallbackProducts.filter((product) => product.sellerId === sellerId)
  }

  async updateProduct(id: string, updates: Partial<Product>): Promise<boolean> {
    await this.ensureConnection()

    if (this.isConnected) {
      const collection = this.getCollection<Product>("products")
      const result = await collection.updateOne({ id }, { $set: updates })
      return result.modifiedCount > 0
    }

    const index = this.fallbackProducts.findIndex((product) => product.id === id)
    if (index === -1) return false

    this.fallbackProducts[index] = { ...this.fallbackProducts[index], ...updates }
    return true
  }

  async deleteProduct(id: string): Promise<boolean> {
    await this.ensureConnection()

    if (this.isConnected) {
      const collection = this.getCollection<Product>("products")
      const result = await collection.deleteOne({ id })
      return result.deletedCount > 0
    }

    const nextProducts = this.fallbackProducts.filter((product) => product.id !== id)
    const deleted = nextProducts.length !== this.fallbackProducts.length
    this.fallbackProducts = nextProducts
    return deleted
  }

  // Cart methods
  async addToCart(userId: string, productId: string, quantity: number): Promise<void> {
    await this.ensureConnection()

    if (this.isConnected) {
      const collection = this.getCollection<CartItem>("cart_items")
      const cartKey = `${userId}-${productId}`

      const existingItem = await collection.findOne({ id: cartKey })

      if (existingItem) {
        await collection.updateOne({ id: cartKey }, { $inc: { quantity: quantity } })
      } else {
        const cartItem: CartItem = {
          id: cartKey,
          userId,
          productId,
          quantity,
          addedAt: new Date().toISOString(),
        }
        await collection.insertOne(cartItem)
      }
    } else {
      const cartKey = `${userId}-${productId}`
      const existingIndex = this.fallbackCartItems.findIndex((item) => item.id === cartKey)

      if (existingIndex >= 0) {
        this.fallbackCartItems[existingIndex].quantity += quantity
      } else {
        this.fallbackCartItems.push({
          id: cartKey,
          userId,
          productId,
          quantity,
          addedAt: new Date().toISOString(),
        })
      }
    }
  }

  async getCartItems(userId: string): Promise<Array<CartItem & { product: Product }>> {
    await this.ensureConnection()

    if (this.isConnected) {
      const cartCollection = this.getCollection<CartItem>("cart_items")
      const productCollection = this.getCollection<Product>("products")

      const cartItems = await cartCollection.find({ userId }).toArray()
      const result = []

      for (const item of cartItems) {
        const product = await productCollection.findOne({ id: item.productId })
        if (product) {
          result.push({ ...item, product })
        }
      }

      return result
    }

    const products = this.fallbackProducts.length > 0 ? this.fallbackProducts : this.getSampleProducts()
    return this.fallbackCartItems
      .filter((item) => item.userId === userId)
      .map((item) => {
        const product = products.find((entry) => entry.id === item.productId)
        if (!product) return null
        return { ...item, product }
      })
      .filter((item): item is CartItem & { product: Product } => item !== null)
  }

  async updateCartItemQuantity(userId: string, productId: string, quantity: number): Promise<void> {
    await this.ensureConnection()

    if (this.isConnected) {
      const collection = this.getCollection<CartItem>("cart_items")
      const cartKey = `${userId}-${productId}`

      if (quantity <= 0) {
        await collection.deleteOne({ id: cartKey, userId })
      } else {
        await collection.updateOne({ id: cartKey, userId }, { $set: { quantity } })
      }
    } else {
      const cartKey = `${userId}-${productId}`
      if (quantity <= 0) {
        this.fallbackCartItems = this.fallbackCartItems.filter((item) => item.id !== cartKey)
      } else {
        const index = this.fallbackCartItems.findIndex((item) => item.id === cartKey)
        if (index >= 0) {
          this.fallbackCartItems[index].quantity = quantity
        }
      }
    }
  }

  async removeFromCart(userId: string, productId: string): Promise<void> {
    await this.ensureConnection()

    if (this.isConnected) {
      const collection = this.getCollection<CartItem>("cart_items")
      const cartKey = `${userId}-${productId}`
      await collection.deleteOne({ id: cartKey })
    } else {
      const cartKey = `${userId}-${productId}`
      this.fallbackCartItems = this.fallbackCartItems.filter((item) => item.id !== cartKey)
    }
  }

  private async seedDataIfEmpty() {
    if (!this.isConnected || !this.db) return

    try {
      const productCollection = this.getCollection<Product>("products")
      const productCount = await productCollection.countDocuments()

      if (productCount === 0) {
        console.log("[v0] Seeding sample data to MongoDB")
        const sampleProducts = this.getSampleProducts()
        await productCollection.insertMany(sampleProducts)

        // Also seed a sample user
        const userCollection = this.getCollection<User>("users")
        const sampleUser: User = {
          id: "user-1",
          name: "John Doe",
          email: "john@example.com",
          password_hash: "$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.s5uIoO", // "password123"
          avatar: "/placeholder.svg?height=40&width=40",
          created_at: new Date().toISOString(),
        }
        await userCollection.insertOne(sampleUser)
      }
    } catch (error) {
      console.error("[v0] Error seeding data:", error)
    }
  }

  private getSampleProducts(): Product[] {
    return [
      {
        id: "product-1",
        title: "Reusable Water Bottle",
        description: "Stainless steel bottle with bamboo cap, keeps drinks cold for 24 hours.",
        price: 850,
        originalPrice: 1500,
        category: "Home & Garden",
        condition: "New",
        images: ["/reusable-water-bottle.png", "/default-product.jpg"],
        sellerId: "user-1",
        sellerName: "John Doe",
        sellerAvatar: "/placeholder.svg?height=40&width=40",
        status: "active",
        views: 0,
        favorites: 0,
        tags: ["eco-friendly", "reusable", "bottle"],
        createdAt: new Date().toISOString(),
      },
      {
        id: "product-2",
        title: "Organic Cotton Tote",
        description: "Sturdy everyday tote made with 100% organic cotton.",
        price: 650,
        originalPrice: 1200,
        category: "Fashion",
        condition: "New",
        images: ["/simple-canvas-tote.png", "/default-product.jpg"],
        sellerId: "user-1",
        sellerName: "John Doe",
        sellerAvatar: "/placeholder.svg?height=40&width=40",
        status: "active",
        views: 0,
        favorites: 0,
        tags: ["organic", "cotton", "sustainable"],
        createdAt: new Date().toISOString(),
      },
      {
        id: "product-3",
        title: "Mid-Century Modern Chair",
        description: "Solid wood frame with a fresh charcoal upholstery finish.",
        price: 7500,
        originalPrice: 18000,
        category: "Furniture",
        condition: "Good",
        images: ["/mid-century-modern-chair.jpg", "/default-product.jpg"],
        sellerId: "user-1",
        sellerName: "John Doe",
        sellerAvatar: "/placeholder.svg?height=40&width=40",
        status: "active",
        views: 0,
        favorites: 0,
        tags: ["furniture", "vintage", "mid-century"],
        createdAt: new Date().toISOString(),
      },
      {
        id: "product-4",
        title: "Acoustic Guitar",
        description: "Warm tone acoustic guitar with a spruce top and soft case.",
        price: 13500,
        originalPrice: 28000,
        category: "Art & Collectibles",
        condition: "Very Good",
        images: ["/acoustic-guitar.png", "/default-product.jpg"],
        sellerId: "user-1",
        sellerName: "John Doe",
        sellerAvatar: "/placeholder.svg?height=40&width=40",
        status: "active",
        views: 0,
        favorites: 0,
        tags: ["music", "guitar", "instrument"],
        createdAt: new Date().toISOString(),
      },
      {
        id: "product-5",
        title: "Designer Handbag",
        description: "Quilted handbag with gold-tone hardware and roomy interior.",
        price: 9200,
        originalPrice: 26000,
        category: "Fashion",
        condition: "Like New",
        images: ["/luxury-quilted-handbag.png", "/default-product.jpg"],
        sellerId: "user-1",
        sellerName: "John Doe",
        sellerAvatar: "/placeholder.svg?height=40&width=40",
        status: "active",
        views: 0,
        favorites: 0,
        tags: ["handbag", "designer", "fashion"],
        createdAt: new Date().toISOString(),
      },
      {
        id: "product-6",
        title: "Eco Starter Bundle",
        description: "Bundle of eco-friendly essentials for a low-waste lifestyle.",
        price: 2100,
        originalPrice: 3800,
        category: "Home & Garden",
        condition: "Excellent",
        images: ["/default-product.jpg", "/reusable-water-bottle.png"],
        sellerId: "user-1",
        sellerName: "John Doe",
        sellerAvatar: "/placeholder.svg?height=40&width=40",
        status: "active",
        views: 0,
        favorites: 0,
        tags: ["bundle", "eco", "home"],
        createdAt: new Date().toISOString(),
      },
    ]
  }

  private getSampleUser(): User {
    return {
      id: "user-1",
      name: "John Doe",
      email: "john@example.com",
      password_hash: "$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.s5uIoO", // "password123"
      avatar: "/placeholder.svg?height=40&width=40",
      created_at: new Date().toISOString(),
    }
  }
}

// Export singleton instance
export const db = new MongoDatabase()
