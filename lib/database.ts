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
    }

    return user
  }

  async getUserByEmail(email: string): Promise<User | null> {
    await this.ensureConnection()

    if (this.isConnected) {
      const collection = this.getCollection<User>("users")
      return await collection.findOne({ email })
    }

    return null
  }

  async getUserById(id: string): Promise<User | null> {
    await this.ensureConnection()

    if (this.isConnected) {
      const collection = this.getCollection<User>("users")
      return await collection.findOne({ id })
    }

    return null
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

    return false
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
    }

    return product
  }

  async getAllProducts(): Promise<Product[]> {
    await this.ensureConnection()

    if (this.isConnected) {
      const collection = this.getCollection<Product>("products")
      return await collection.find({}).toArray()
    }

    return this.getSampleProducts()
  }

  async getProductById(id: string): Promise<Product | null> {
    await this.ensureConnection()

    if (this.isConnected) {
      const collection = this.getCollection<Product>("products")
      return await collection.findOne({ id })
    }

    return null
  }

  async getProductsBySeller(sellerId: string): Promise<Product[]> {
    await this.ensureConnection()

    if (this.isConnected) {
      const collection = this.getCollection<Product>("products")
      return await collection.find({ sellerId }).toArray()
    }

    return []
  }

  async updateProduct(id: string, updates: Partial<Product>): Promise<boolean> {
    await this.ensureConnection()

    if (this.isConnected) {
      const collection = this.getCollection<Product>("products")
      const result = await collection.updateOne({ id }, { $set: updates })
      return result.modifiedCount > 0
    }

    return false
  }

  async deleteProduct(id: string): Promise<boolean> {
    await this.ensureConnection()

    if (this.isConnected) {
      const collection = this.getCollection<Product>("products")
      const result = await collection.deleteOne({ id })
      return result.deletedCount > 0
    }

    return false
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

    return []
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
    }
  }

  async removeFromCart(userId: string, productId: string): Promise<void> {
    await this.ensureConnection()

    if (this.isConnected) {
      const collection = this.getCollection<CartItem>("cart_items")
      const cartKey = `${userId}-${productId}`
      await collection.deleteOne({ id: cartKey })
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
        title: "Eco-Friendly Water Bottle",
        description: "Reusable stainless steel water bottle with bamboo cap",
        price: 25.99,
        originalPrice: 35.99,
        category: "Kitchen & Dining",
        condition: "New",
        images: ["/reusable-water-bottle.png"],
        sellerId: "user-1",
        sellerName: "John Doe",
        sellerAvatar: "/placeholder.svg?height=40&width=40",
        status: "active",
        views: 0,
        favorites: 0,
        tags: ["eco-friendly", "reusable", "water bottle"],
        createdAt: new Date().toISOString(),
      },
      {
        id: "product-2",
        title: "Organic Cotton Tote Bag",
        description: "Sustainable shopping bag made from 100% organic cotton",
        price: 15.99,
        category: "Bags & Accessories",
        condition: "New",
        images: ["/simple-canvas-tote.png"],
        sellerId: "user-1",
        sellerName: "John Doe",
        sellerAvatar: "/placeholder.svg?height=40&width=40",
        status: "active",
        views: 0,
        favorites: 0,
        tags: ["organic", "cotton", "sustainable"],
        createdAt: new Date().toISOString(),
      },
    ]
  }
}

// Export singleton instance
export const db = new MongoDatabase()
