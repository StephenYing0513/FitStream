import { Ivs } from "@aws-sdk/client-ivs";
import { IvschatClient, CreateRoomCommand } from "@aws-sdk/client-ivschat";
import { fromEnv } from "@aws-sdk/credential-providers";
import dotenv from 'dotenv';

// Ensure environment variables are loaded
dotenv.config();

// Log environment variables for debugging
const region = process.env.AWS_REGION || 'us-west-2';
const accessKey = process.env.AWS_ACCESS_KEY_ID;
const secretKey = process.env.AWS_SECRET_ACCESS_KEY;

// Log AWS configuration for debugging
console.log('IVS Client Initialization:');
console.log(`Region: ${region}`);
console.log(`Access Key ID exists: ${!!accessKey}`);
console.log(`Secret Access Key exists: ${!!secretKey}`);

// Configure AWS clients with credentials from environment variables
const ivsClient = new Ivs({
    region: region,
    credentials: fromEnv()
});

const ivsChatClient = new IvschatClient({
    region: region,
    credentials: fromEnv()
});

async function createIVSChannel(channelName) {
    try {
        console.log(`Attempting to create IVS channel: ${channelName}`);
        
        // Channel creation parameters
        const params = {
            name: channelName,
            latencyMode: "LOW",
            type: "BASIC",
            authorized: false,
            tags: {
                project: "fitstream",
            },
        };

        console.log('Channel creation params:', JSON.stringify(params, null, 2));
        
        // Create channel
        const response = await ivsClient.createChannel(params);
        console.log('Channel created successfully:', response.channel.arn);

        // Return channel information
        const channelInfo = {
            arn: response.channel.arn,
            name: response.channel.name,
            ingestEndpoint: response.channel.ingestEndpoint,
            playbackUrl: response.channel.playbackUrl,
            streamKey: response.streamKey.value,
            latencyMode: response.channel.latencyMode,
            type: response.channel.type,
        };

        return channelInfo;
    } catch (error) {
        console.error("Error when creating IVS channel:", JSON.stringify({
            name: error.name,
            message: error.message,
            code: error.code,
            $metadata: error.$metadata
        }, null, 2));
        throw error;
    }
}


async function createIVSChatRoom(roomName) {
    try {
        const params = {
            name: roomName,
            maximumMessageLength: 500,
            maximumMessageRatePerSecond: 5,
            messageReviewHandler: {
                fallbackResult: "ALLOW",
            }
        };
        
        const command = new CreateRoomCommand(params);
        const response = await ivsChatClient.send(command);
        
        if (!response.id || !response.arn) {
            throw new Error('Chat Room missing necessary information');
        }
        
        const chatRoomInfo = {
            id: response.id,
            arn: response.arn,
            name: response.name,
            createTime: response.createTime
        };
         
        return chatRoomInfo;
    } catch (error) {
        throw error;
    }
}

export { createIVSChannel, createIVSChatRoom };