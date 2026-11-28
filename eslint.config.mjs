import next from "eslint-config-next";

const config = [...next, { ignores: [".next/**", "coverage/**", "data/**"] }];

export default config;
