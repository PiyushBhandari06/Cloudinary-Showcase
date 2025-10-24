import { NextRequest, NextResponse } from "next/server";
import { v2 as cloudinary } from 'cloudinary';
import { auth } from '@clerk/nextjs/server'

// Configuration
cloudinary.config({ 
    cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME, 
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

interface CloudinaryUploadResult {
    public_id: string;
    [key: string]: any;
}

export async function POST(request: NextRequest) {
    const { userId } = await auth();

    if(!userId) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    //this is universal way to send an image/file in nextjs:
    try {
        const formData = await request.formData();
        const file = formData.get('file') as File || null;

        if (!file) {
            return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
        }

        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);
        // these two lines can single handedly handle any file upload in nextjs

        const result = await new Promise<CloudinaryUploadResult>(
            (resolve, reject) => {
                const uploadStream = cloudinary.uploader.upload_stream(
                    {   
                        resource_type: 'image',
                        folder: 'image-uploads' 
                    },
                    (error, result) => {
                        if (error) return reject(error);
                        else resolve(result as CloudinaryUploadResult);
                    }
                )
                uploadStream.end(buffer);
            }
        )
        return NextResponse.json({ publicId: result.public_id }, { status: 200 });

    } catch (error) {
        console.log('Upload image Error:', error); 
        return NextResponse.json({ error: 'Failed to upload image' }, { status: 500 });
    }
}