const axios = require("axios");
const getAccessToken = require("./auth");
require("dotenv").config();

async function Log(stack, level, pkg, message) {

    const token = await getAccessToken();

    await axios.post(
        `${process.env.BASE_URL}/logs`,
        {
            stack,
            level,
            package: pkg,
            message
        },
        {
            headers: {
                Authorization: `Bearer ${token}`
            }
        }
    );

}

module.exports = Log;