# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

### Labnova integration
The optional `VITE_LABNOVA_BRIDGE_URL` build variable points to the HTTPS Labnova bridge server (without `/bridge/v1`). When enabled and a clinic has permission, requests and approved results appear in **التحاليل والأشعة** in the patient file. If the variable is unset, the existing files section is unchanged. Configure links and permissions using the [Labnova bridge runbook](https://github.com/omargadelkareem/labnova-system/blob/feature/clinova-labnova-link/docs/CLINOVA_BRIDGE.md); keep Firebase credentials on the server only.
