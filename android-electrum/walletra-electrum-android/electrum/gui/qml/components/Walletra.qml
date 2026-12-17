import QtQuick
import QtQuick.Layouts
import QtQuick.Controls
import QtQuick.Controls.Material

Pane {
    id: root
    objectName: "Walletra"
    property string title: qsTr("Walletra Connection")

    padding: constants.paddingLarge

    Flickable {
        anchors.fill: parent
        contentHeight: pageLayout.implicitHeight
        clip: true

        ColumnLayout {
            id: pageLayout
            width: parent.width
            spacing: constants.paddingLarge

            Label {
                text: qsTr("Connect to Walletra")
                font.pixelSize: constants.fontSizeXLarge
                font.bold: true
                Layout.fillWidth: true
            }

            Label {
                text: qsTr("Connect your Electrum wallet to Walletra to view approved public wallet information.")
                wrapMode: Text.WordWrap
                Layout.fillWidth: true
            }

            Rectangle {
                Layout.fillWidth: true
                implicitHeight: 1
                color: Material.dividerColor
            }

            Label {
                text: qsTr("Connection status")
                font.bold: true
            }

            Label {
                Layout.fillWidth: true
                text: Walletra.connectionState === "connected"
                    ? qsTr("Connected")
                    : Walletra.connectionState === "approval_pending"
                        ? qsTr("Waiting for your approval")
                        : Walletra.connectionState === "wallet_not_loaded"
                            ? qsTr("Open an Electrum wallet first")
                            : qsTr("Not connected")
                color: Walletra.connectionState === "connected"
                    ? Material.color(Material.Green)
                    : Material.foreground
                wrapMode: Text.WordWrap
            }

            Label {
                visible: Walletra.approvalPending
                text: qsTr("Approve sharing wallet information with Walletra?")
                font.bold: true
                wrapMode: Text.WordWrap
                Layout.fillWidth: true
            }

            Label {
                visible: Walletra.approvalPending
                text: qsTr("This prototype requests your Bitcoin network, balance and up to five receiving addresses. No seed phrase or private keys are requested.")
                wrapMode: Text.WordWrap
                Layout.fillWidth: true
            }

            Button {
                visible: !Walletra.approvalPending && Walletra.connectionState !== "connected"
                text: qsTr("Request connection")
                Layout.fillWidth: true
                enabled: !!Daemon.currentWallet
                onClicked: Walletra.requestConnection()
            }

            Button {
                visible: Walletra.approvalPending
                text: qsTr("Approve connection")
                Layout.fillWidth: true
                highlighted: true
                onClicked: Walletra.approveConnection()
            }

            Button {
                visible: Walletra.approvalPending
                text: qsTr("Reject")
                Layout.fillWidth: true
                onClicked: Walletra.rejectConnection()
            }

            Label {
                visible: Walletra.connectionState === "connected"
                text: qsTr("Wallet information")
                font.bold: true
            }

            Label {
                visible: Walletra.connectionState === "connected"
                text: qsTr("Network: ") + (Walletra.walletInfo.network || "Unknown")
                Layout.fillWidth: true
            }

            Label {
                visible: Walletra.connectionState === "connected"
                text: qsTr("Confirmed balance: ") + (Walletra.walletInfo.confirmed_balance_sat || 0) + " sat"
                Layout.fillWidth: true
                wrapMode: Text.WordWrap
            }

            Label {
                visible: Walletra.connectionState === "connected"
                text: qsTr("Unconfirmed balance: ") + (Walletra.walletInfo.unconfirmed_balance_sat || 0) + " sat"
                Layout.fillWidth: true
                wrapMode: Text.WordWrap
            }

            Button {
                visible: Walletra.connectionState === "connected"
                text: qsTr("Disconnect")
                Layout.fillWidth: true
                onClicked: Walletra.disconnectWallet()
            }

            Label {
                text: qsTr("Walletra currently provides a local connection prototype. Website pairing and secure data relay are not yet enabled.")
                wrapMode: Text.WordWrap
                opacity: 0.7
                Layout.fillWidth: true
            }
        }
    }
}
