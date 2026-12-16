# FreshTrack architecture and database design

The diagrams use Mermaid, which GitHub draws automatically.

## 1. System architecture

```mermaid
flowchart LR
    U[Browser<br/>React 18 + Vite] -->|Axios, httpOnly session cookie<br/>x-household-id header| API[Express API<br/>/api/v1]
    API -->|Mongoose| DB[(MongoDB Atlas)]
    subgraph Client
      R[React Router<br/>lazy pages] --- C[Context: Auth, Household]
      C --- S[services/*.js<br/>all HTTP calls]
    end
    U --- Client
```

## 2. Request pipeline (backend)

```mermaid
flowchart TD
    A[Request] --> B[helmet, CORS, JSON parser, rate limit]
    B --> C{protect<br/>valid session cookie?}
    C -- no --> X1[401]
    C -- yes --> D{resolveScope<br/>personal or household member?}
    D -- not a member --> X2[404]
    D -- ok --> E[validate with zod<br/>params, query, body]
    E -- invalid --> X3[400 with field errors]
    E -- valid --> F[controller<br/>HTTP only]
    F --> G[service<br/>business logic]
    G --> H[(Mongoose models)]
    G -. error .-> Z[central error handler<br/>no stack traces to clients]
```

Layer rule: routes wire middleware, controllers translate HTTP, services hold the logic, models define data.
The pure algorithms (`expiry`, `recipeMatcher`, `foodRescue`, `householdPolicy`, analytics period helpers) have no database access, so they are unit-tested directly.

## 3. Database schema

```mermaid
erDiagram
    USER ||--o{ HOUSEHOLD_MEMBER : "is a"
    HOUSEHOLD ||--|{ HOUSEHOLD_MEMBER : "has (embedded)"
    HOUSEHOLD ||--o{ INVITATION : "has (embedded)"
    USER ||--o{ PANTRY_ITEM : "owns, personal scope"
    HOUSEHOLD ||--o{ PANTRY_ITEM : "owns, shared scope"
    PANTRY_ITEM ||--o{ INVENTORY_EVENT : "history"
    PANTRY_ITEM |o--o{ WASTE_ENTRY : "optional reference"
    USER ||--o{ SHOPPING_ITEM : "creates"
    USER }o--o{ RECIPE : "favourites"

    USER {
        ObjectId _id PK
        string name
        string email UK
        string passwordHash
        string units
        int alertWindowDays
        string dietaryPreferences
        ObjectId favoriteRecipeIds FK
    }
    HOUSEHOLD {
        ObjectId _id PK
        string name
        ObjectId ownerId FK
    }
    HOUSEHOLD_MEMBER {
        ObjectId userId FK
        string role "owner, member or viewer"
        date joinedAt
    }
    INVITATION {
        string email
        string role "member or viewer"
        string tokenHash "SHA-256, never the token"
        date expiresAt
        string status "pending, accepted, revoked"
    }
    PANTRY_ITEM {
        ObjectId _id PK
        string name
        string category
        number quantity "never below 0"
        string unit
        date purchaseDate
        date expiryDate "status is computed, never stored"
        string location
        number unitCost
        number lowStockThreshold
        ObjectId ownerId "exactly one of ownerId or householdId"
        ObjectId householdId "exactly one of ownerId or householdId"
        ObjectId createdBy FK
    }
    INVENTORY_EVENT {
        ObjectId pantryItemId FK
        string itemName "kept after the item is deleted"
        string eventType "added, consumed, adjusted, discarded"
        number quantity
        number quantityAfter
        ObjectId performedBy FK
        date createdAt
    }
    WASTE_ENTRY {
        ObjectId pantryItemId FK "optional"
        string itemName
        string category
        number quantity
        string unit
        string reason
        number estimatedCost "optional"
        date recordedAt
    }
    SHOPPING_ITEM {
        string name
        number quantity
        string unit
        boolean isPurchased
        boolean addedToPantry "stops double-adding"
    }
    RECIPE {
        ObjectId _id PK
        string title
        object ingredients "name, quantity, unit, optional"
        string instructions
        string dietaryTags
        string source "builtin"
    }
```

Indexes: `PantryItem` on `(ownerId, expiryDate)`, `(householdId, expiryDate)`, `(ownerId, name)`, `(householdId, name)`; `WasteEntry` and `InventoryEvent` on scope plus date; `User.email` unique; `Household.members.userId`; `Recipe.title` text and a partial unique index on `(source, externalId)`.

## 4. Joining a household

```mermaid
sequenceDiagram
    participant O as Owner
    participant API as API
    participant DB as MongoDB
    participant G as Guest (invited email)
    O->>API: POST /households/:id/invitations {email, role}
    API->>DB: store SHA-256 hash of a random 256-bit token
    API-->>O: token (shown once)
    O-->>G: shares the link /invite/token (no email is sent)
    G->>API: POST /households/invitations/accept {token}
    API->>DB: find by hash, check pending, unexpired, email matches
    API->>DB: ONE atomic update: add member and mark accepted<br/>(re-checks pending, unexpired, not already a member)
    API-->>G: joined as member or viewer
```

## 5. Food Rescue Engine

```mermaid
flowchart LR
    P[In-stock pantry items] --> M[Match every recipe<br/>coverage per ingredient]
    R[20 built-in recipes] --> M
    M --> U[Recipe Usefulness<br/>per item, 0 to 100]
    P --> E[Expiry Urgency 0 to 100]
    P --> Q[Quantity Priority 0 to 100]
    E --> S[Priority = 0.60 E + 0.25 Q + 0.15 U]
    Q --> S
    U --> S
    S --> L[Level: high 70+, medium 40+, low]
    S --> K[Recipes ranked by coverage<br/>and use of high-priority items]
```
Expired items are not scored and are not used in recipe matching unless the user asks. The score is a heuristic for what to use first, not a food-safety assessment.
