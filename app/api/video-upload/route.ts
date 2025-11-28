import { NextRequest, NextResponse } from "next/server";
import { v2 as cloudinary } from 'cloudinary';
import { auth } from '@clerk/nextjs/server'
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Configuration
cloudinary.config({ 
    cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME, 
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

interface CloudinaryUploadResult {
    public_id: string;
    bytes: number;
    duration?: number;
    [key: string]: any;
}

export async function POST(request: NextRequest) {
    //🤍this is universal way to send a file in nextjs:
    try {
        // 1. check user is authenticated
        const { userId } = await auth();

        if(!userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        // 2. check cloudinary config vars are present
        if(
            !process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || 
            !process.env.CLOUDINARY_API_KEY || 
            !process.env.CLOUDINARY_API_SECRET
        ) {
            return NextResponse.json({ error: 'Cloudinary not configured' }, { status: 500 });
        }

        // 3. get the file and other form data
        const formData = await request.formData();
        const file = formData.get('file') as File || null;

        const title = formData.get('title') as string;
        const description = formData.get('description') as string;
        const originalSize = formData.get('originalSize') as string;

        if (!file) {
            return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
        }
        
        // 4. convert given file to bytes(in arraybuffer format) then to buffer(node.js buffer fromat) for cloudinary
        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);

        // 5. upload to cloudinary using upload_stream
        const result = await new Promise<CloudinaryUploadResult>(
            (resolve, reject) => {
                const uploadStream = cloudinary.uploader.upload_stream(
                    {   
                        resource_type: 'video',
                        folder: 'video-uploads' ,
                        // to optimize video during upload :-
                        transformations: [
                            { quality: 'auto', fetch_format: 'mp4' }
                        ]
                    },
                    (error, result) => {
                        if (error) return reject(error);
                        else resolve(result as CloudinaryUploadResult);
                    }
                )
                uploadStream.end(buffer);
            }
        )

        // 6. save video info to database
        const video = await prisma.video.create({
            data: {
                title,
                description,
                publicId: result.public_id,
                originalSize: originalSize,
                compressedSize: String(result.bytes),
                duration: result.duration || 0,
            }
        })
        return NextResponse.json({ video }, { status: 201 });

    } catch (error) {
        console.log('Upload video Error:', error); //🔴
        return NextResponse.json({ error: 'Failed to upload video' }, { status: 500 });
    }finally {
        await prisma.$disconnect();
    }
}