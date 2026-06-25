const axios = require("axios");
require("dotenv").config();

let accessToken = null;

async function getAccessToken() {

    if (accessToken) {
        return accessToken;
    }

    const response = await axios.post(
        `${process.env.BASE_URL}/auth`,
        {
            email: process.env.EMAIL,
            name: process.env.NAME,
            rollNo: process.env.ROLLNO,
            accessCode: process.env.ACCESS_CODE,
            clientID: process.env.CLIENT_ID,
            clientSecret: process.env.CLIENT_SECRET
        }
    );

    accessToken = response.data.access_token;

    return accessToken;
}

module.exports = getAccessToken;