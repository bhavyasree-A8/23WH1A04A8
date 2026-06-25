require("dotenv").config();

const express = require("express");
const getTopNotifications = require("./priorityInbox");

// Import your logging middleware from the parent folder
const { Log } = require("../logging-middleware");

const app = express();

app.get("/", async (req, res) => {
    try {

        const notifications = await getTopNotifications();

        await Log(
            "backend",
            "info",
            "service",
            "Fetched top 10 priority notifications"
        );

        res.json(notifications);

    } catch (err) {

        await Log(
            "backend",
            "error",
            "service",
            err.message
        );

        res.status(500).json({
            error: err.message
        });
    }
});

const PORT = 3000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});