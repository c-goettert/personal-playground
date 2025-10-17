#!/bin/bash

# Deployment script for Synology DS224+
# Usage: ./deploy-to-synology.sh [SYNOLOGY-IP] [USERNAME]

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Check arguments
if [ -z "$1" ]; then
    echo -e "${RED}Error: Synology IP address required${NC}"
    echo "Usage: ./deploy-to-synology.sh [SYNOLOGY-IP] [USERNAME]"
    echo "Example: ./deploy-to-synology.sh 192.168.1.100 admin"
    exit 1
fi

SYNOLOGY_IP=$1
USERNAME=${2:-admin}
REMOTE_PATH="/volume1/docker/foreclosure-notifier"

echo -e "${BLUE}🚀 Deploying Foreclosure Notifier to Synology DS224+${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════${NC}"
echo ""
echo "Target: $USERNAME@$SYNOLOGY_IP:$REMOTE_PATH"
echo ""

# Check if .env exists locally
if [ ! -f ".env" ]; then
    echo -e "${YELLOW}⚠️  Warning: .env file not found locally${NC}"
    echo "You will need to configure it on the Synology after deployment"
    echo ""
fi

# Create remote directory
echo -e "${BLUE}📁 Creating remote directory...${NC}"
ssh $USERNAME@$SYNOLOGY_IP "mkdir -p $REMOTE_PATH"

# Transfer files (excluding node_modules, data, logs)
echo -e "${BLUE}📦 Transferring files...${NC}"
rsync -avz --progress \
    --exclude 'node_modules' \
    --exclude 'data' \
    --exclude 'logs' \
    --exclude '.git' \
    --exclude '.env' \
    ./ $USERNAME@$SYNOLOGY_IP:$REMOTE_PATH/

echo ""
echo -e "${GREEN}✅ Files transferred successfully!${NC}"
echo ""

# Show next steps
echo -e "${BLUE}📋 Next steps:${NC}"
echo ""
echo "1. Connect to Synology via SSH:"
echo -e "   ${YELLOW}ssh $USERNAME@$SYNOLOGY_IP${NC}"
echo ""
echo "2. Navigate to project directory:"
echo -e "   ${YELLOW}cd $REMOTE_PATH${NC}"
echo ""
echo "3. Install dependencies:"
echo -e "   ${YELLOW}npm install --production${NC}"
echo ""
echo "4. Configure environment:"
echo -e "   ${YELLOW}cp env.example .env${NC}"
echo -e "   ${YELLOW}nano .env${NC}"
echo ""
echo "5. Test email configuration:"
echo -e "   ${YELLOW}npm run test-email${NC}"
echo ""
echo "6. Start as service:"
echo -e "   ${YELLOW}npm install -g pm2${NC}"
echo -e "   ${YELLOW}pm2 start src/index.js --name foreclosure-notifier${NC}"
echo -e "   ${YELLOW}pm2 save${NC}"
echo -e "   ${YELLOW}pm2 startup${NC}"
echo ""
echo -e "${GREEN}🎉 Deployment preparation complete!${NC}"




