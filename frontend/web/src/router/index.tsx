import { createHashRouter } from "react-router-dom";


export const router = createHashRouter([
  {
    path: "/",
    // element: <></>,
    children: [
      {
        path: "/",
        element: <div className="bg-zinc-500">Opam</div>,
      }
    ],
  },
]);
