import ky from "ky";

const isReactNative =
  typeof navigator !== "undefined" && navigator.product === "ReactNative";

const api = ky.create({
  credentials: "include",
  headers: {
    "X-Client-Platform": isReactNative ? "app" : "web",
  },
});

export { api };
