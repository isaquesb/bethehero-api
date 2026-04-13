import { env } from './env.js'
import { buildApp } from './app.js'

const app = buildApp()

app.listen({ port: env.PORT, host: env.HOST })
  .then((address) => {
    app.log.info(`bethehero-api listening on ${address}`)
  })
  .catch((err) => {
    app.log.error(err)
    process.exit(1)
  })
