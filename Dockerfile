FROM node:20-slim

RUN apt-get update -y && apt-get install -y openssl

WORKDIR  /home/node/k6-performance-kit

USER node

CMD [ "/home/node/k6-performance-kit/.docker/command.sh" ]