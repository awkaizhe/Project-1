# PDF-aligned database table names

Run `npm run db:pdf-names` once after `npm run db:align`.

| Chapter 4 data component | Physical MySQL table |
|---|---|
| Users | `users` |
| Customers | `customers` |
| Sellers | `sellers` |
| Administrators | `administrators` |
| Wardrobe | `wardrobe` |
| ClothingItems | `clothing_items` |
| Outfits / OutfitItems | `outfits` / `outfit_items` |
| Products | `products` |
| Cart / CartItems | `cart` / `cart_items` |
| Orders / OrderItems | `orders` / `order_items` |
| Wishlist | `wishlist` |
| Posts / Comments | `posts` / `comments` |
| Reports | `reports` |
| AIRecommendations | `ai_recommendations` |
| ChatbotSessions / ChatbotMessages | `chatbot_sessions` / `chatbot_messages` |

The following extra tables implement functions already specified by the PDF: `calendar_entries`, `post_likes`, `follows`, `moderation_cases`, and `ai_usage_logs`.
