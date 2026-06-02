"use client"

import { useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Separator } from "@/components/ui/separator"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Search,
  ShoppingCart,
  Heart,
  Menu,
  Plus,
  LogOut,
  Settings,
  Package,
  Leaf,
  CreditCard,
  LayoutDashboard,
} from "lucide-react"
import { useAuth } from "@/lib/auth"
import { useCart } from "@/lib/cart"

export function Header() {
  const [searchQuery, setSearchQuery] = useState("")
  const { user, logout } = useAuth()
  const { items } = useCart()

  const cartItemCount = items.reduce((total, item) => total + item.quantity, 0)

  return (
    <header className="sticky top-4 z-50 w-full px-4 sm:px-6 lg:px-8">
      <div className="container mx-auto">
        <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl shadow-lg shadow-black/5 supports-[backdrop-filter]:bg-white/5">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
            {/* Logo */}
            <Link href="/" className="flex items-center space-x-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary">
                <Leaf className="h-5 w-5 text-primary-foreground" />
              </div>
              <span className="text-lg font-bold text-primary sm:text-xl">EcoFinds</span>
            </Link>

            {user && (
              <nav className="hidden lg:flex items-center space-x-6">
                <Button variant="ghost" asChild>
                  <Link href="/browse" className="flex items-center space-x-2">
                    <Search className="h-4 w-4" />
                    <span>Browse</span>
                  </Link>
                </Button>
                <Button variant="ghost" className="relative" asChild>
                  <Link href="/cart" className="flex items-center space-x-2">
                    <ShoppingCart className="h-4 w-4" />
                    <span>Cart</span>
                    {cartItemCount > 0 && (
                      <Badge className="absolute -top-2 -right-2 h-5 w-5 rounded-full p-0 text-xs">
                        {cartItemCount}
                      </Badge>
                    )}
                  </Link>
                </Button>
                <Button variant="outline" asChild>
                  <Link href="/sell" className="flex items-center space-x-2">
                    <Plus className="h-4 w-4" />
                    <span>Sell</span>
                  </Link>
                </Button>
              </nav>
            )}

            {user && (
              <div className="hidden md:flex flex-1 max-w-md mx-8">
                <div className="relative w-full">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search for sustainable treasures..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 bg-white/20 border-white/30 backdrop-blur-sm"
                  />
                </div>
              </div>
            )}

            {/* User Actions */}
            <div className="flex items-center space-x-4">
              {user ? (
                <>
                  {/* Favorites - Hidden on mobile, shown in desktop */}
                  <Button variant="ghost" size="icon" className="hidden lg:flex" asChild>
                    <Link href="/favorites">
                      <Heart className="h-5 w-5" />
                    </Link>
                  </Button>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={user.avatar || "/placeholder.svg"} alt={user.name} />
                          <AvatarFallback className="bg-primary text-primary-foreground">
                            {user.name.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                      className="w-56 bg-white/95 backdrop-blur-xl border-white/20"
                      align="end"
                      forceMount
                    >
                      <div className="flex items-center justify-start gap-2 p-2">
                        <div className="flex flex-col space-y-1 leading-none">
                          <p className="font-medium">{user.name}</p>
                          <p className="w-[200px] truncate text-sm text-muted-foreground">{user.email}</p>
                        </div>
                      </div>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild>
                        <Link href="/dashboard" className="cursor-pointer">
                          <LayoutDashboard className="mr-2 h-4 w-4" />
                          Dashboard
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href="/my-listings" className="cursor-pointer">
                          <Package className="mr-2 h-4 w-4" />
                          My Listings
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem asChild>
                        <Link href="/checkout" className="cursor-pointer">
                          <CreditCard className="mr-2 h-4 w-4" />
                          Checkout
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href="/cart" className="lg:hidden cursor-pointer">
                          <ShoppingCart className="mr-2 h-4 w-4" />
                          Cart
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href="/favorites" className="lg:hidden cursor-pointer">
                          <Heart className="mr-2 h-4 w-4" />
                          Favorites
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href="/settings" className="cursor-pointer">
                          <Settings className="mr-2 h-4 w-4" />
                          Profile
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={logout} className="cursor-pointer">
                        <LogOut className="mr-2 h-4 w-4" />
                        Logout
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </>
              ) : (
                <div className="flex items-center space-x-2">
                  <Button variant="ghost" asChild>
                    <Link href="/login">Sign in</Link>
                  </Button>
                  <Button asChild>
                    <Link href="/register">Sign up</Link>
                  </Button>
                </div>
              )}

              {/* Mobile Menu */}
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" className="lg:hidden">
                    <Menu className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-80">
                  <SheetHeader>
                    <SheetTitle>Menu</SheetTitle>
                  </SheetHeader>
                  <div className="mt-6 space-y-6">
                    {user && (
                      <div className="space-y-4">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                          <Input
                            placeholder="Search for items..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-10"
                          />
                        </div>
                        <Separator />
                      </div>
                    )}

                    <div className="space-y-2">
                      <Button variant="ghost" className="w-full justify-start" asChild>
                        <Link href="/browse">
                          <Search className="mr-2 h-4 w-4" />
                          Browse
                        </Link>
                      </Button>
                      <Button variant="ghost" className="w-full justify-start" asChild>
                        <Link href="/cart">
                          <ShoppingCart className="mr-2 h-4 w-4" />
                          Cart
                          {cartItemCount > 0 && (
                            <Badge className="ml-auto h-5 w-5 rounded-full p-0 text-xs">{cartItemCount}</Badge>
                          )}
                        </Link>
                      </Button>
                      <Button variant="ghost" className="w-full justify-start" asChild>
                        <Link href="/sell">
                          <Plus className="mr-2 h-4 w-4" />
                          Sell
                        </Link>
                      </Button>
                    </div>

                    {user ? (
                      <>
                        <Separator />
                        <div className="space-y-2">
                          <Button variant="ghost" className="w-full justify-start" asChild>
                            <Link href="/dashboard">
                              <LayoutDashboard className="mr-2 h-4 w-4" />
                              Dashboard
                            </Link>
                          </Button>
                          <Button variant="ghost" className="w-full justify-start" asChild>
                            <Link href="/my-listings">
                              <Package className="mr-2 h-4 w-4" />
                              My Listings
                            </Link>
                          </Button>
                          <Button variant="ghost" className="w-full justify-start" asChild>
                            <Link href="/purchase-history">
                              <CreditCard className="mr-2 h-4 w-4" />
                              Purchase History
                            </Link>
                          </Button>
                          <Button variant="ghost" className="w-full justify-start" onClick={logout}>
                            <LogOut className="mr-2 h-4 w-4" />
                            Logout
                          </Button>
                        </div>
                      </>
                    ) : (
                      <>
                        <Separator />
                        <div className="space-y-2">
                          <Button className="w-full" asChild>
                            <Link href="/login">Sign in</Link>
                          </Button>
                          <Button variant="outline" className="w-full" asChild>
                            <Link href="/register">Sign up</Link>
                          </Button>
                        </div>
                      </>
                    )}
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
