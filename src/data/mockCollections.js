export const mockCollections = [
  {
    name: "users",
    label: "Users",
    accent: "#d2a93a",
    fields: [
      { name: "_id", type: "ObjectId", notes: "Primary identifier" },
      { name: "name", type: "String", notes: "Full display name" },
      { name: "email", type: "String", notes: "Login and notifications" },
      { name: "role", type: "String", notes: "Access tier" },
      { name: "createdAt", type: "Date", notes: "Signup timestamp" }
    ],
    items: [
      {
        _id: "64a1e7d49f3c4f001",
        name: "Alice Harper",
        email: "alice@example.com",
        role: "admin",
        createdAt: "2024-02-02T10:35:00Z"
      },
      {
        _id: "64a1e7d49f3c4f002",
        name: "Bruno Chan",
        email: "bruno@example.com",
        role: "editor",
        createdAt: "2024-03-13T08:10:00Z"
      },
      {
        _id: "64a1e7d49f3c4f003",
        name: "Carmen Diaz",
        email: "carmen@example.com",
        role: "viewer",
        createdAt: "2024-01-27T22:50:00Z"
      }
    ]
  },
  {
    name: "orders",
    label: "Orders",
    accent: "#1a6a46",
    fields: [
      { name: "_id", type: "ObjectId", notes: "Primary identifier" },
      { name: "userId", type: "ObjectId", notes: "Reference to users._id" },
      { name: "total", type: "Number", notes: "Currency in USD" },
      { name: "status", type: "String", notes: "Order lifecycle" },
      { name: "updatedAt", type: "Date", notes: "Latest change timestamp" }
    ],
    items: [
      {
        _id: "74b2f8c59f3c4f301",
        userId: "64a1e7d49f3c4f002",
        total: 129.5,
        status: "processing",
        updatedAt: "2024-04-04T12:05:00Z"
      },
      {
        _id: "74b2f8c59f3c4f302",
        userId: "64a1e7d49f3c4f001",
        total: 43.0,
        status: "fulfilled",
        updatedAt: "2024-04-01T17:35:00Z"
      },
      {
        _id: "74b2f8c59f3c4f303",
        userId: "64a1e7d49f3c4f003",
        total: 15.99,
        status: "cancelled",
        updatedAt: "2024-03-28T08:25:00Z"
      }
    ]
  },
  {
    name: "products",
    label: "Products",
    accent: "#2f3e60",
    fields: [
      { name: "_id", type: "ObjectId", notes: "Primary identifier" },
      { name: "name", type: "String", notes: "Public product name" },
      { name: "sku", type: "String", notes: "Stock keeping unit" },
      { name: "price", type: "Number", notes: "Currency in USD" },
      { name: "inventory", type: "Number", notes: "Units available" }
    ],
    items: [
      {
        _id: "84c3g9d69f3c4f701",
        name: "Carbon Bottle",
        sku: "CARBON-20",
        price: 29.95,
        inventory: 202
      },
      {
        _id: "84c3g9d69f3c4f702",
        name: "Noise Cancelling Headset",
        sku: "SOUND-55",
        price: 199,
        inventory: 45
      },
      {
        _id: "84c3g9d69f3c4f703",
        name: "Midnight Hoodie",
        sku: "HOOD-13",
        price: 64,
        inventory: 120
      }
    ]
  }
];
