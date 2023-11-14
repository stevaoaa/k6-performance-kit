FROM node:20-slim

RUN apt-get update -y && apt-get install -y openssl

WORKDIR  /home/node/teds-performance-test

USER node

CMD [ "/home/node/teds-performance-test/.docker/command.sh" ]