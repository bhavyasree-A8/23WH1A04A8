const axios = require("axios");
const getAccessToken = require("./auth");

const priority = {
    Placement: 3,
    Result: 2,
    Event: 1
};

async function getTopNotifications() {

    const token = await getAccessToken();

    const response = await axios.get(
        "http://4.224.186.213/evaluation-service/notifications",
        {
            headers: {
                Authorization: `Bearer ${token}`
            }
        }
    );

    const notifications = response.data.notifications;

    notifications.sort((a, b) => {

        const priorityDifference =
            priority[b.Type] - priority[a.Type];

        if (priorityDifference !== 0)
            return priorityDifference;

        return new Date(b.Timestamp) - new Date(a.Timestamp);

    });

    return notifications.slice(0, 10);
}

module.exports = getTopNotifications;