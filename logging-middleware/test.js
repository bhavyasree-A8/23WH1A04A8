const { Log } = require("./index");

(async () => {
    try {

        await Log(
            "backend",
            "info",
            "handler",
            "Logging middleware test"
        );

        console.log("Log sent successfully");

    } catch (err) {
        console.error(err.response?.data || err.message);
    }
})();