## Sample output: Skill extraction (example)

```json
{
  "required": [
    { "id": "react", "name": "React", "category": "must_have", "weight": 0.22, "rationale": "Core UI development framework for the role." },
    { "id": "typescript", "name": "TypeScript", "category": "must_have", "weight": 0.15, "rationale": "Used across the codebase for maintainability and safety." },
    { "id": "api_integration", "name": "REST API Integration", "category": "must_have", "weight": 0.12, "rationale": "Role requires consuming backend APIs and handling auth." }
  ],
  "adjacent": [
    { "id": "testing", "name": "Frontend Testing", "category": "adjacent", "weight": 0.05, "rationale": "Improves confidence and reduces regressions." }
  ]
}
```

## Sample output: Answer evaluation (example)

```json
{
  "score": 58,
  "confidence": 0.62,
  "evidence": ["Can describe hooks usage and component composition.", "Mentions basic memoization."],
  "gaps": ["No concrete profiling workflow described.", "Limited understanding of render waterfalls."],
  "reason": "You’ve got the fundamentals, but the answer lacked specific debugging/profiling steps and trade-offs.",
  "followUpNeeded": true
}
```

## Sample output: Learning plan (example)

```json
{
  "totalWeeks": 4,
  "hoursPerWeek": 6,
  "goal": "Become production-ready for a React Frontend Engineer role.",
  "weeks": [
    {
      "week": 1,
      "focus": ["React rendering model", "State management basics"],
      "milestones": ["Explain re-render causes and fixes", "Refactor a component with memoization where appropriate"],
      "resources": [
        { "title": "React Docs: Rendering", "url": "https://react.dev/learn/rendering-lists", "type": "docs", "reason": "Grounding in React mental model.", "estHours": 2 }
      ],
      "estHours": 6
    }
  ],
  "notes": ["Prefer small projects to cement skills.", "Revisit gaps after each week with a mock interview."]
}
```

