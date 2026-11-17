import "dotenv/config";
import app from "./app.js";

const PORT_NUMBER = Number(process.env.PORT) || 6000;
app.listen(PORT_NUMBER, () =>
  console.log(`API running on port ${PORT_NUMBER}`),
);
