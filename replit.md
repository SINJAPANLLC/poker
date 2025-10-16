# Overview

This is a Texas Hold'em poker game application built with a modern full-stack architecture. The application provides a web-based poker game interface where players can participate in poker hands with betting actions (fold, call, raise, check). The system manages game state including player hands, community cards, pot management, and betting rounds through different game phases (betting, flop, turn, river, showdown).

The application now includes user authentication with secure password hashing (bcrypt) and persistent chip balance tracking across games stored in PostgreSQL database.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture

**Framework & Build System**
- React with TypeScript for type-safe component development
- Vite as the build tool and development server, configured with hot module replacement (HMR)
- Wouter for lightweight client-side routing

**UI Component System**
- shadcn/ui component library with Radix UI primitives for accessible, unstyled components
- Tailwind CSS for utility-first styling with custom design tokens
- Component architecture uses the "New York" style variant from shadcn/ui
- CSS variables for theming support with light/dark mode capability

**State Management & Data Fetching**
- TanStack Query (React Query) for server state management and caching
- Custom API client (`apiRequest`) wrapping fetch with JSON handling and credential management
- Query configuration disables automatic refetching for explicit control

**Design Patterns**
- Path aliases (@, @shared, @assets) for clean imports and separation of concerns
- Component composition pattern using Radix UI's slot mechanism
- Custom hooks for reusable logic (useToast, useIsMobile)

## Backend Architecture

**Server Framework**
- Express.js server with TypeScript
- ESM module system throughout the application
- Custom middleware for request logging with response time tracking

**API Structure**
- RESTful API endpoints under `/api` prefix
- Game management endpoints:
  - POST `/api/game` - Create new game (accepts optional userId parameter)
  - GET `/api/game/:id` - Retrieve game state
  - POST `/api/game/:id/action` - Submit player action
  - GET `/api/games` - Retrieve all games
- Authentication endpoints:
  - POST `/api/auth/register` - Register new user with bcrypt password hashing
  - POST `/api/auth/login` - Login user with password verification
- User management endpoints:
  - GET `/api/user/:id` - Retrieve user information
  - PATCH `/api/user/:id/chips` - Update user chip balance
- Zod schema validation for request payloads

**Storage Layer**
- Abstracted storage interface (IStorage) for flexibility
- Database implementation (DatabaseStorage) using PostgreSQL with Drizzle ORM
- Separation of storage logic from route handlers for testability
- Persistent game state and user data storage in PostgreSQL

**Error Handling**
- Centralized error handling middleware
- Consistent JSON error responses with status codes
- Input validation using Zod with automatic error messages

## Data Layer

**Database Configuration**
- Drizzle ORM configured for PostgreSQL with Neon serverless driver
- Type-safe schema definitions with automatic TypeScript inference
- Migration system using drizzle-kit

**Schema Design**
- Users table with UUID primary keys, username-based authentication, and chip balance tracking (default: 1000)
- Passwords securely stored using bcrypt hashing (salt rounds: 10)
- Games table storing complete game state as JSONB with completion status tracking
- Game state includes userId for tracking user's chip balance across games
- Shared schema definitions between client and server in `/shared` directory

**Data Models**
- Card system with suit (hearts, diamonds, clubs, spades) and rank (2-A)
- Player model tracking chips, hand, bets, and game status
- GameState model managing players, community cards, pot, phase, and deck
- Type-safe action types (fold, call, raise, check)

## External Dependencies

**Database & Infrastructure**
- Neon PostgreSQL serverless database (actively used for user and game data persistence)
- Drizzle ORM for database operations and migrations
- bcryptjs for secure password hashing and verification
- connect-pg-simple for potential session storage

**UI & Styling**
- Radix UI primitives for 30+ accessible component patterns
- Tailwind CSS with PostCSS for styling
- class-variance-authority (CVA) for variant-based component styling
- clsx and tailwind-merge for conditional class name handling

**Development Tools**
- Replit-specific plugins for development (cartographer, dev-banner, runtime error overlay)
- TypeScript with strict mode enabled
- esbuild for server bundle compilation

**Validation & Forms**
- Zod for runtime type validation
- drizzle-zod for schema-to-Zod conversion
- React Hook Form with Radix UI integration (@hookform/resolvers)

**Utilities**
- date-fns for date manipulation
- nanoid for unique ID generation
- embla-carousel-react for carousel components
- cmdk for command palette functionality