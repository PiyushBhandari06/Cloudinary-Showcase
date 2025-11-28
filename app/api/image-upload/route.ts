import { NextRequest, NextResponse } from "next/server";
import { v2 as cloudinary } from 'cloudinary';
import { auth } from '@clerk/nextjs/server'

// Configuration
cloudinary.config({ 
    cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME, 
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

// interface for the response from Cloudinary upload
interface CloudinaryUploadResult {
    // interface CloudinaryUploadResult is a TypeScript interface that describes the shape of an object returned after uploading to Cloudinary.
    public_id: string;
    // This means the object must contain a property named public_id, and it must be a string.
    [key: string]: any; 
    // This is an index signature.
    // It means the object can have any number of additional properties, with:
        // keys as strings
        // values of any type
}
// It defines that:
// The upload result will always have a public_id.
// It may also include many other fields like url, secure_url, format, width, height, etc.
// Because Cloudinary returns many dynamic fields, this index signature ensures TypeScript doesn’t complain.



//🤍this is universal way to send an image/file in nextjs:
export async function POST(request: NextRequest) {
    // 1. check user is authenticated :-

    // with destructuring:-
    const { userId } = await auth();
    // without destructuring:-
        // const data = await auth();
        // const userId = data.userId;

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
    try {
        const formData = await request.formData();
        // What does formData() do?
        // It reads the incoming HTTP request body (usually from a <form> submission) and converts it into a FormData object.
        const file = formData.get('file') as File || null;     // we are typecasting given file(to upload) to File type
        

        if (!file) {
            return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
        }

        // 4. convert given file to bytes(in arraybuffer format) then to buffer(node.js buffer fromat) for cloudinary

        // This following code takes a file, uploaded through a Next.js API route, converts it into raw bytes, and uploads it to Cloudinary using an upload stream.
        // Finally, it returns the uploaded image’s public_id to the client.

        // 🤍these two lines can single handedly handle any file upload in nextjs:
        const bytes = await file.arrayBuffer();   // reads/modifies the uploaded file into -> raw binary data (bytes) in an ArrayBuffer format.
        // “Give me the raw bytes of the file.”
        const buffer = Buffer.from(bytes);        // converts those bytes(currently in an ArrayBuffer format) into a Node.js Buffer format, which Cloudinary server needs.
        //  “Now, convert those bytes into a Buffer so Cloudinary can understand it.”
        // ✔ This flow makes the file compatible with Cloudinary's upload stream.

        // 5. upload to cloudinary using upload_stream
        const result = await new Promise<CloudinaryUploadResult>(   //<CloudinaryUploadResult> tells TypeScript the Promise will resolve with that shape.
            (resolve, reject) => {
                const uploadStream = cloudinary.uploader.upload_stream(     //Cloudinary gets the raw bytes and stores the image.
                    {   //options
                        resource_type: 'image', //→ tells Cloudinary the file is an image.
                        folder: 'image-uploads' //→ saved in your Cloudinary folder.
                    },
                    (error, result) => {    //callback
                        if (error) return reject(error);
                        else resolve(result as CloudinaryUploadResult);
                    }
                )
                uploadStream.end(buffer);
            }
        )
        return NextResponse.json({ publicId: result.public_id }, { status: 200 });

    } catch (error) {
        console.log('Upload image Error:', error); //🔴
        return NextResponse.json({ error: 'Failed to upload image' }, { status: 500 });
    }
}