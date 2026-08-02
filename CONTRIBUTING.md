# Contributing to StudyOS

Thank you for your interest in contributing to StudyOS! This guide will help you get started.

## Code of Conduct

Be respectful, inclusive, and constructive. We're all here to build something useful together.

## Getting Started

### Prerequisites

- Node.js 20+
- npm or yarn
- Git
- A code editor (VS Code recommended)

### Development Setup

1. **Fork and clone**
   ```bash
   git clone https://github.com/your-username/studyos.git
   cd studyos/web
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment**
   ```bash
   cp .env.example .env.local
   # Edit .env.local with your credentials
   ```

4. **Start development server**
   ```bash
   npm run dev
   ```

## Development Workflow

### Branch Naming

- `feature/description` - New features
- `fix/description` - Bug fixes
- `docs/description` - Documentation
- `refactor/description` - Code refactoring

### Commit Messages

Follow conventional commits:

```
type(scope): description

- feat: New feature
- fix: Bug fix
- docs: Documentation
- refactor: Code restructuring
- test: Adding tests
- chore: Maintenance tasks
```

Examples:
```
feat(chat): add streaming support
fix(upload): handle large files
docs(api): update rate limit docs
```

## Code Standards

### TypeScript

- Enable strict mode
- Explicit return types for functions
- Interface over type when possible
- No `any` types without justification

### React

- Functional components with hooks
- Server Components by default
- Client components only when necessary
- Props interface at top of file

### Styling

- Tailwind CSS for styling
- shadcn/ui for components
- Mobile-first responsive design
- Dark mode support

### File Organization

```
src/
├── app/                    # Pages and API routes
├── components/
│   ├── ui/                # Reusable UI components
│   └── [feature]/         # Feature-specific components
├── lib/
│   └── [module]/          # Core business logic
└── types/                  # Shared type definitions
```

## Testing

### Running Tests

```bash
# Run all tests
npm test

# Run specific test file
npm test -- path/to/test.test.ts

# Run with coverage
npm test -- --coverage
```

### Writing Tests

- Test files next to source: `file.ts` → `file.test.ts`
- Focus on behavior, not implementation
- Mock external dependencies
- Clear test descriptions

```typescript
describe('calculateSM2', () => {
  it('increases interval for correct response', () => {
    const result = calculateSM2(4, 2.5, 1, 1);
    expect(result.interval).toBeGreaterThan(1);
  });
});
```

## Pull Requests

### Before Submitting

1. **Run checks**
   ```bash
   npm run lint
   npm run type-check
   npm test
   npm run build
   ```

2. **Update documentation** if needed

3. **Add tests** for new features

### PR Template

```markdown
## Summary
Brief description of changes

## Changes
- Change 1
- Change 2

## Testing
- [ ] Tests pass locally
- [ ] New tests added
- [ ] Manual testing done

## Related Issues
Fixes #123
```

### Review Process

1. Submit PR against `main` branch
2. Automated checks must pass
3. At least one approval required
4. Address review feedback
5. Squash merge when approved

## Architecture Guidelines

### Adding New API Routes

1. Create route in `src/app/api/[name]/route.ts`
2. Add Zod schema in `src/lib/validations/schemas/`
3. Use validation middleware
4. Use structured logger
5. Document in API.md

```typescript
import { validateBody, unauthorizedResponse } from '@/lib/validations/middleware';
import { logger } from '@/lib/logging/logger';

export async function POST(request: NextRequest) {
  const routeLogger = logger.child({ route: 'myroute' });

  // Auth check
  if (!user) return unauthorizedResponse();

  // Validation
  const validation = await validateBody(request, schema);
  if (!validation.success) return validation.error;

  // Logic
  try {
    // ...
  } catch (error) {
    routeLogger.error('Error', { error });
    return internalErrorResponse();
  }
}
```

### Adding New Components

1. Create in appropriate directory
2. Add TypeScript interface for props
3. Use Tailwind for styling
4. Export from index if shared

```typescript
interface MyComponentProps {
  title: string;
  onAction: () => void;
}

export function MyComponent({ title, onAction }: MyComponentProps) {
  return (
    <div className="p-4 rounded-lg bg-card">
      <h2 className="text-lg font-semibold">{title}</h2>
      <button onClick={onAction}>Action</button>
    </div>
  );
}
```

### Adding New Learning Features

1. Add types in `src/lib/learning/types.ts`
2. Implement logic in `src/lib/learning/`
3. Create API route
4. Add frontend component
5. Update documentation

## Reporting Issues

### Bug Reports

Include:
- Steps to reproduce
- Expected behavior
- Actual behavior
- Environment (browser, OS)
- Screenshots if applicable

### Feature Requests

Include:
- Use case description
- Proposed solution
- Alternatives considered
- Willingness to contribute

## Questions?

- Open a discussion on GitHub
- Check existing issues and PRs
- Review documentation

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
