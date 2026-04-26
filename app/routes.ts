import {type RouteConfig, index, route} from "@react-router/dev/routes";

export default [
    index("routes/home.tsx"),
    route('/auth', 'routes/auth.tsx'),
    route('/upload', 'routes/upload.tsx'),
    route('/resume/:id', 'routes/resume.tsx'),
    route('/assessment/new', 'routes/assessment.new.tsx'),
    route('/assessment/:id', 'routes/assessment.$id.tsx'),
    route('/assessment/:id/suggestions', 'routes/assessment.$id.suggestions.tsx'),
    route('/wipe', 'routes/wipe.tsx'),
    route('*', 'routes/not-found.tsx'),
] satisfies RouteConfig;
