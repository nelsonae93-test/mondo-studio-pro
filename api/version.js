// Identify the active deployment without exposing environment details.
export default function version(req,res){
 res.setHeader('Cache-Control','no-store')
 res.status(200).json({version:process.env.VERCEL_DEPLOYMENT_ID || process.env.VERCEL_GIT_COMMIT_SHA || process.env.VERCEL_URL || 'local'})
}
